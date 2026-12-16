import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
  readonly k: number;
}

const MAX_N = 6;
const MAX_EDGES = 8;
const MAX_W = 50;

const header = solveNote(
  'returns the smallest budget that, by repairing every road costing at most that much, links node 0 to node n - 1 within k roads, or -1 if no budget does',
  'n (nodes 0 to n - 1), edges (each [u, v, w]: a two-way road costing w to repair) and k (the most roads allowed on the trip)',
  'A plain function with a breadth-first search inside; nothing here needs a class.',
  'Choosing the cheapest repair threshold (or capacity, or clearance level) that still leaves a short enough route.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The road map: roads affordable at the current budget lit, hop counts on the reached nodes. */
function roadPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const d = Array.isArray(v['d']) ? (v['d'] as unknown[]) : [];
  const dist = Array.from({ length: input.n }, (_, k) => {
    const x = d[k];
    return typeof x === 'number' && x >= 0 ? x : null;
  });
  const money = num(v['money']);
  const costs = Array.isArray(v['costs']) ? (v['costs'] as unknown[]).map(S) : [];
  const x = num(v['x']);
  const y = num(v['y']);
  const lo = num(v['lo']);
  const hi = num(v['hi']);
  const frontier = money !== null ? [`budget ${S(money)}`, `k = ${S(input.k)}`] : lo !== null && hi !== null ? [`costs ${costs.join(', ')}`, `window ${S(lo)}..${S(hi)}`] : costs.length > 0 ? [`costs ${costs.join(', ')}`] : [`k = ${S(input.k)}`];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b, w]) => ({ u: a ?? 0, v: b ?? 0, w: w ?? 0 })),
    directed: false,
    current: x,
    settled: dist.flatMap((t, k) => (t === null ? [] : [k])),
    frontier,
    frontierLabel: money !== null ? 'budget being tested' : 'candidate budgets',
    dist,
    edge: x !== null && y !== null && y >= 0 ? [x, y] : null,
    treeEdges: money === null ? [] : input.edges.filter((e) => (e[2] ?? 0) <= money).map(([a, b]) => [a ?? 0, b ?? 0] as const),
  };
}

export const minimumCostToRepairEdgesToTraverseAGraph = problem<In, number>({
  id: 'minimum-cost-to-repair-edges-to-traverse-a-graph',
  title: 'Minimum Cost to Repair Edges to Traverse a Graph',
  source: restCredit(1098, 'Minimum Cost to Repair Edges to Traverse a Graph', [
    tufPage('minimum-cost-to-repair-edges-to-traverse-a-graph', 'Minimum Cost to Repair Edges to Traverse a Graph'),
  ]),
  family: 'graph',
  catalogueIds: ['t1098'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${String(MAX_N)}. Travel goes from node 0 to node n - 1.` },
    { name: 'edges', label: 'Roads', hint: `One per line: "u v cost", cost 1 to ${String(MAX_W)}. Roads go both ways. 1 to ${String(MAX_EDGES)} roads, no repeats, no loops.` },
    { name: 'k', label: 'Most roads k', hint: 'A whole number from 1 to n: the trip may use at most this many roads.' },
  ],
  limits: `2–${String(MAX_N)} nodes, 1–${String(MAX_EDGES)} roads with costs 1–${String(MAX_W)}, k from 1 to n. (The original allows 50,000 nodes, 100,000 roads and costs up to 10^9; six nodes keep every search visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: true, maxEdges: MAX_EDGES, maxW: MAX_W });
    if (!e.ok) return e;
    if (e.input.length === 0) return err('edges', 'Enter at least one road as "u v cost".');
    const seen = new Set<string>();
    for (const [i, { u, v, w }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(i + 1)}: a road must join two different nodes.`);
      if (w < 1) return err('edges', `Line ${S(i + 1)}: a repair costs at least 1.`);
      const key = u < v ? `${S(u)}-${S(v)}` : `${S(v)}-${S(u)}`;
      if (seen.has(key)) return err('edges', `Line ${S(i + 1)}: the road between ${S(u)} and ${S(v)} is listed twice.`);
      seen.add(key);
    }
    const k = intValue(raw['k'], 'k', 1, n.input);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v, w }) => [u, v, w]), k: k.input } };
  },
  oracle({ n, edges, k }) {
    let best = Array.from({ length: n }, (_, x) => (x === 0 ? 0 : Infinity));
    for (let step = 0; step < k; step++) {
      const nextBest = best.slice();
      for (const [u, v, w] of edges) {
        const a = u ?? 0;
        const b = v ?? 0;
        const c = w ?? 0;
        nextBest[b] = Math.min(nextBest[b] ?? Infinity, Math.max(best[a] ?? Infinity, c));
        nextBest[a] = Math.min(nextBest[a] ?? Infinity, Math.max(best[b] ?? Infinity, c));
      }
      best = nextBest;
    }
    const ans = best[n - 1] ?? Infinity;
    return Number.isFinite(ans) ? ans : -1;
  },
  format: (o) => S(o),
  pic: roadPic,
  brute: {
    name: 'Try every repair cost from cheapest up',
    idea: 'The best budget is always one of the road costs. Try them from smallest to largest; for each, run a breadth-first search over the affordable roads and stop at the first budget whose shortest trip from 0 to n - 1 uses at most k roads.',
    watch: ['costs', 'money', 'd', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, edges, k }) {
  const costs = [...new Set(edges.map((e) => e[2]))].sort((p, q) => p - q);
  for (const money of costs) {
    const d = Array(n).fill(-1);
    d[0] = 0;
    const queue = [0];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      for (const [u, v, w] of edges) {
        const y = u === x ? v : v === x ? u : -1;
        if (y !== -1 && w <= money && d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
    if (d[n - 1] !== -1 && d[n - 1] <= k) {
      return money;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Lists the distinct road costs in increasing order as costs.', 'The cheapest working budget equals the dearest road on some trip, so only these values need trying.', 'A Set drops repeats; sort with p - q orders the numbers by value.', 'Trying every integer budget from 1 up would work but takes far longer.', 'Reducing a search space to the values that can matter.'),
      N(3, 'Tries each budget money, cheapest first.', 'The first budget that works is the smallest one.', 'for...of over the sorted costs.', 'Going from dearest down would have to finish the whole list.', 'A linear search for the first success.'),
      N(4, 'Creates d, the number of roads to reach each node, all unknown (-1).', 'Each budget gets its own fresh search.', 'An array of n entries filled with -1.', 'Infinity also works as "unreached".', 'Initialising a BFS hop-count array.'),
      N(5, 'Sets node 0 as reached using 0 roads.', 'The trip starts at node 0.', 'A plain assignment.', 'Nothing else is known before searching.', 'Seeding a breadth-first search.'),
      N(6, 'Puts node 0 in the queue.', 'Nodes are expanded in the order they are reached.', 'An array read by a moving head index.', 'shift() costs O(n) each call.', 'Starting a breadth-first search.'),
      N(7, 'Takes the next waiting node at position h.', 'BFS expands nodes nearest first, so the first arrival uses the fewest roads.', 'h moves forward until the queue is used up.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(8, 'Reads that node as x.', 'Roads touching x are examined next.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(9, 'Looks at every road [u, v, w].', 'This version has no neighbour lists, so it scans all roads for each node.', 'Array destructuring of the road triple.', 'Building adjacency lists once is faster; the optimal version does.', 'Searching a graph straight from its edge list.'),
      N(10, 'Finds y, the far end of the road if it touches x, else -1.', 'Roads are two-way, so x may be either end.', 'A nested conditional picks v, u or -1.', 'Two separate if checks would do the same.', 'Walking an undirected edge from either end.'),
      N(11, 'Checks the road touches x, is affordable and leads somewhere new.', 'Only repaired roads can be used, and a node is reached once.', 'All three tests must hold; && stops at the first false one.', 'Checking w <= money first would skip unrelated roads sooner; the result is the same.', 'Filtering edges by a threshold in a search.'),
      N(12, 'Records y as one road further than x.', 'BFS reaches y first along a trip with the fewest roads.', 'd[x] + 1 stored at d[y].', 'Costs are not added: only the number of roads matters here.', 'Recording a BFS layer.'),
      N(13, 'Adds y to the back of the queue.', 'Its roads will be examined in turn.', 'push appends to the queue.', 'A stack would lose the fewest-roads guarantee.', 'Enqueuing in a BFS.'),
      N(17, 'Checks whether node n - 1 was reached within k roads.', 'That is exactly when this budget is enough.', 'd[n - 1] must not be -1 and must be at most k.', 'Checking only reachability would ignore the k limit.', 'Testing a candidate against the goal.'),
      N(18, 'Returns this budget.', 'Every cheaper budget already failed, so this is the smallest.', 'money is one of the road costs.', 'Continuing would only find dearer budgets.', 'Stopping a search at the first success.'),
      N(21, 'Returns -1 because no budget works.', 'Even with every road repaired, node n - 1 is too far or unreachable.', 'The loop ended without returning.', 'Returning Infinity would not match the expected output.', 'Reporting failure after an exhaustive search.'),
    ],
    complexity: { time: 'O(n · m²)', space: 'O(n + m)', reason: 'Up to m budgets are tried; each search expands up to n nodes and scans all m roads per node. The cost list and the queue are linear.' },
  },
  optimal: {
    name: 'Binary search on the budget, BFS to check',
    idea: 'If a budget works, every larger one works too (more roads are repaired). So binary search over the sorted distinct costs; to test a budget, run one BFS over neighbour lists, using only roads that cost at most the budget, and see whether node n - 1 is within k roads.',
    watch: ['adj', 'u', 'v', 'w', 'costs', 'money', 'd', 'queue', 'h', 'x', 'y', 'lo', 'hi', 'ans', 'mid', 'ok'],
    listing: `function solve({ n, edges, k }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const costs = [...new Set(edges.map((e) => e[2]))].sort((p, q) => p - q);
  function fits(money) {
    const d = Array(n).fill(-1);
    d[0] = 0;
    const queue = [0];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      for (const [y, w] of adj[x]) {
        if (w <= money && d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
    return d[n - 1] !== -1 && d[n - 1] <= k;
  }
  let lo = 0;
  let hi = costs.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const ok = fits(costs[mid]);
    if (ok) {
      ans = costs[mid];
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Each search should only look at roads touching the current node.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list once for many searches.'),
      N(3, 'Takes each road [u, v, w].', 'Both ends must list the road with its cost.', 'Array destructuring of the triple.', 'Indexing e[0], e[1], e[2] reads the same.', 'Reading a weighted edge list.'),
      N(4, 'Adds [v, w] to u\'s list.', 'From u you can cross to v if w is affordable.', 'push appends a pair of neighbour and cost.', 'An object {to, cost} is clearer but longer.', 'Storing a weighted undirected edge.'),
      N(5, 'Adds [u, w] to v\'s list.', 'Roads are two-way.', 'push on the other end\'s list.', 'Leaving this out makes the road one-way.', 'Storing the reverse direction.'),
      N(7, 'Lists the distinct road costs in increasing order as costs.', 'The answer is one of these values, and sorted order allows binary search.', 'A Set drops repeats; sort with p - q orders by value.', 'Binary searching over 1..max cost also works but tests more budgets.', 'Building the search space of a binary search on the answer.'),
      N(8, 'Defines fits, which tests one budget.', 'The binary search calls the same check many times.', 'A nested function that sees n, k and adj.', 'Inlining it in the loop would make the loop hard to read.', 'The predicate of a binary search on the answer.'),
      N(9, 'Creates d, the roads needed to reach each node, all -1.', 'Each test starts from nothing.', 'An array of n entries filled with -1.', 'Infinity also works as "unreached".', 'Initialising a BFS hop-count array.'),
      N(10, 'Marks node 0 as reached with 0 roads.', 'Every trip starts at node 0.', 'A plain assignment.', 'Nothing else is known yet.', 'Seeding a breadth-first search.'),
      N(11, 'Puts node 0 in the queue.', 'Nodes are expanded in order of discovery.', 'An array read with a head index.', 'shift() would cost O(n) per call.', 'Starting a breadth-first search.'),
      N(12, 'Moves the head h to the next waiting node.', 'Nearest-first order gives the fewest roads.', 'Stops when h passes the queue\'s end.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(13, 'Reads that node as x.', 'Its roads are examined next.', 'queue[h] is the node at the head.', 'Using queue[h] repeatedly reads worse.', 'Dequeuing in a BFS.'),
      N(14, 'Visits each road [y, w] leaving x.', 'Only roads touching x can extend a trip from x.', 'for...of over x\'s neighbour list with destructuring.', 'Scanning every road per node is the slower brute force.', 'Expanding a node in a graph search.'),
      N(15, 'Checks the road is affordable and y is still unreached.', 'Unrepaired roads are closed, and a node is reached once.', 'Both tests must hold.', 'Pre-filtering adj per budget would rebuild lists every test.', 'Filtering edges by a threshold.'),
      N(16, 'Records y as one road further than x.', 'BFS reaches y first by the fewest roads.', 'd[x] + 1 stored at d[y].', 'Costs are not summed; only the road count matters.', 'Recording a BFS layer.'),
      N(17, 'Adds y to the back of the queue.', 'Its roads will be explored later.', 'push appends to the queue.', 'A stack would break the fewest-roads order.', 'Enqueuing in a BFS.'),
      N(21, 'Returns whether node n - 1 is reached within k roads.', 'That decides whether this budget is enough.', 'Unreached (-1) or more than k roads both mean no.', 'Stopping the BFS as soon as n - 1 is reached would save a little work.', 'Answering a yes/no predicate.'),
      N(23, 'Starts lo at the cheapest cost\'s index.', 'The answer, if any, lies between lo and hi.', 'Index 0 of costs.', 'Searching values instead of indices also works.', 'Opening a binary search window.'),
      N(24, 'Starts hi at the dearest cost\'s index.', 'With every road repaired, this is the last budget worth testing.', 'The last index of costs.', 'A half-open window [lo, hi) is another common style.', 'Opening a binary search window.'),
      N(25, 'Starts ans at -1, the answer if nothing works.', 'If even the dearest budget fails, -1 is returned.', 'A sentinel overwritten by each working budget.', 'Testing the dearest budget first and exiting early is equivalent.', 'Remembering the best success in a binary search.'),
      N(26, 'Keeps halving while the window is non-empty.', 'Each test rules out half of the remaining budgets.', 'The window lo..hi shrinks every pass.', 'lo < hi with a different update rule is another valid style.', 'The loop of a binary search on the answer.'),
      N(27, 'Picks mid, the middle index of the window.', 'Testing the middle halves the window either way.', 'Integer division by rounding down.', 'lo + ((hi - lo) >> 1) avoids overflow in fixed-size integers.', 'Choosing a binary search probe.'),
      N(28, 'Tests the budget costs[mid] and stores the result in ok.', 'The test runs a whole BFS, so it is run once and remembered.', 'A single call to fits with the probed cost.', 'Calling fits inside the if would hide the search behind a condition.', 'Evaluating the predicate at the probe.'),
      N(29, 'Branches on whether the budget works.', 'Working means the answer is this or cheaper; failing means it is dearer.', 'A test of the stored result.', 'Monotonicity is what makes this one test enough.', 'The decision of a binary search.'),
      N(30, 'Records costs[mid] as the best working budget so far.', 'It works, and anything found later will be cheaper.', 'A plain assignment.', 'Returning lo at the end instead needs the sentinel handled separately.', 'Remembering the latest success.'),
      N(31, 'Moves hi below mid to look for a cheaper budget.', 'Budgets above mid cannot beat it.', 'hi becomes mid - 1.', 'Setting hi = mid needs a lo < hi loop to terminate.', 'Shrinking the window from the right.'),
      N(33, 'Moves lo above mid.', 'This budget fails, so every cheaper one fails too.', 'lo becomes mid + 1.', 'Moving by one only would lose the logarithmic speed.', 'Shrinking the window from the left.'),
      N(36, 'Returns the smallest working budget, or -1.', 'The window is empty, so every budget is decided.', 'ans holds the last success found.', 'Returning costs[lo] would need a bounds check.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O((n + m) log m)', space: 'O(n + m)', reason: 'Sorting the costs is O(m log m); binary search runs about log m tests and each BFS visits n nodes and 2m list entries. The neighbour lists hold 2m entries.' },
  },
  teaching: {
    statement: 'A country has n towns (0 to n - 1) and m two-way roads, all broken. Road [u, v, w] costs w to repair. You pick one budget: every road costing at most the budget gets repaired, the rest stay broken. Find the smallest budget that lets you travel from town 0 to town n - 1 using at most k roads, or -1 if no budget does.',
    inputFormat: 'n: number of towns. edges: one road per line, "u v w". k: the most roads the trip may use.',
    outputFormat: 'One whole number: the smallest working budget, or -1.',
    intuition: 'Raising the budget only repairs more roads, so a working budget stays working. That monotone yes/no shape is exactly what binary search on the answer needs; the check itself is a BFS that counts roads.',
    bruteForce: 'Try each distinct cost from cheapest up, running a BFS over affordable roads each time; return the first that reaches n - 1 within k roads. Up to m searches.',
    optimal: 'Binary search over the sorted distinct costs, with one BFS per probe: O((n + m) log m).',
    edgeCases: ['A single road straight from 0 to n - 1 → its cost is the answer.', 'Town n - 1 unreachable even with all roads → -1.', 'The cheap route uses too many roads → a dearer, shorter route decides the answer.', 'Costs up to 10^9 in the original: compare them, never add them, so nothing overflows.'],
    mistakes: ['Adding costs along the path; the budget is the single dearest road used, not a sum.', 'Running Dijkstra on cost and ignoring the k-road limit.', 'Calling the check twice per probe, or searching budgets that are not road costs without care for the bounds.'],
    hints: ['If budget B works, does budget B + 1 work?', 'For one fixed budget, how do you check the trip fits in k roads?'],
    interview: 'State the monotonicity first, then "binary search on the answer + BFS check". Mention that the candidate budgets are just the distinct costs, and that a modified Bellman-Ford over k rounds (minimising the largest cost) is an alternative O(k · m).',
  },
  examples: [
    { name: 'Cheaper route within k', raw: { n: '4', edges: '0 1 7\n1 3 2\n0 2 3\n2 3 9\n0 3 12', k: '2' }, why: 'Route 0-1-3 needs budget 7 and route 0-2-3 needs 9; the direct road needs 12. With two roads allowed, 7 is the answer.' },
    { name: 'Only one road allowed', raw: { n: '4', edges: '0 1 7\n1 3 2\n0 2 3\n2 3 9\n0 3 12', k: '1' }, why: 'Only the direct road 0-3 fits in one road, so the budget must reach 12.' },
    { name: 'Long cheap route is too long', raw: { n: '5', edges: '0 1 1\n1 2 1\n2 3 1\n3 4 1\n0 4 40', k: '3' }, why: 'The cheap route uses 4 roads, over the limit of 3, so the 40-cost road decides the answer.' },
    { name: 'Disconnected', raw: { n: '4', edges: '0 1 5\n2 3 4', k: '3' }, why: 'No set of repairs joins 0 to 3, so the answer is -1.' },
    { name: 'A single road', raw: { n: '2', edges: '0 1 50', k: '1' }, why: 'The smallest graph: the only road must be repaired, budget 50.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push([a, b]);
    const m = randInt(rand, 1, Math.min(MAX_EDGES, pairs.length));
    const lines: string[] = [];
    for (let t = 0; t < m; t++) {
      const at = randInt(rand, 0, pairs.length - 1);
      const [a, b] = pairs.splice(at, 1)[0] ?? [0, 1];
      lines.push(`${S(a)} ${S(b)} ${S(randInt(rand, 1, rand() < 0.5 ? 9 : MAX_W))}`);
    }
    return { n: S(n), edges: lines.join('\n'), k: S(randInt(rand, 1, n)) };
  },
});
