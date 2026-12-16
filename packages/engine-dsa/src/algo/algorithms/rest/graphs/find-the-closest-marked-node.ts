import type { Parsed, Viz } from '../../../types.js';
import { graphViz, trueAt } from '../../graph/kit.js';
import { N, S, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Arc = [number, number, number];

interface In {
  readonly n: number;
  readonly edges: Arc[];
  readonly s: number;
  readonly marked: number[];
}

const MAX_N = 6;
const MAX_EDGES = 10;

/** One "from to weight" per line (or separated by semicolons). Repeats are allowed, as in the original. */
function arcLines(raw: string | undefined, n: number): Parsed<Arc[]> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('edges', 'Enter at least one edge: from, to and weight, like 0 1 4.');
  if (parts.length > MAX_EDGES) return err('edges', `${S(parts.length)} edges is over the limit of ${S(MAX_EDGES)}.`);
  const out: Arc[] = [];
  for (const [i, p] of parts.entries()) {
    const m = /^(\d+)[\s,]+(\d+)[\s,]+(\d+)$/.exec(p);
    if (m === null) return err('edges', `Edge ${S(i + 1)} ("${p}") should be three whole numbers: from, to, weight.`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u >= n || v >= n) return err('edges', `Edge ${S(i + 1)}: nodes are numbered 0 to ${S(n - 1)}.`);
    if (u === v) return err('edges', `Edge ${S(i + 1)} goes from a node to itself; self-loops are not allowed.`);
    if (w < 1 || w > 20) return err('edges', `Edge ${S(i + 1)}: the weight ${S(w)} must be from 1 to 20.`);
    out.push([u, v, w]);
  }
  return { ok: true, input: out };
}

const header = solveNote(
  'returns the length of the shortest directed path from s to any marked node, or -1 if none can be reached',
  'n, edges ([from, to, weight] triples), s (the start) and marked (the target nodes)',
  'A plain function is enough; the graph is built inside it.',
  'Finding the nearest of several destinations: closest open hospital, nearest warehouse with stock.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? x : Infinity)) : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = nums(v['dist']);
  const done = Array.isArray(v['done']) ? (v['done'] as unknown[]).map((x) => x === true) : [];
  const u = at(v['u']);
  const g = graphViz(input.n, input.edges.map(([a, b]) => [a, b] as [number, number]), {
    directed: true,
    current: u !== null && u < input.n ? u : null,
    settled: trueAt(done),
    dist: dist.length === input.n ? dist.map((x) => (Number.isFinite(x) ? x : null)) : undefined,
    frontier: input.marked,
    frontierLabel: 'Marked targets',
  });
  return { ...g, edges: input.edges.map(([a, b, w]) => ({ u: a, v: b, w })) } as Viz;
}

export const findTheClosestMarkedNode = problem<In, number>({
  id: 'find-the-closest-marked-node',
  title: 'Find the Closest Marked Node',
  source: restCredit(943, 'Find The Closest Marked Node', [
    tufPage('find-the-closest-marked-node', 'Find The Closest Marked Node'),
    doocs(2737, 'Find the Closest Marked Node'),
    leetcode('find-the-closest-marked-node', 2737, 'Find the Closest Marked Node'),
  ]),
  family: 'graph',
  catalogueIds: ['t0943'],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 0 to n − 1. 2 to ${S(MAX_N)}.` },
    { name: 'edges', label: 'One-way edges', hint: `One edge per line: from, to, weight (like 0 1 4). Weight 1 to 20, up to ${S(MAX_EDGES)} edges; repeats allowed.`, multiline: true },
    { name: 's', label: 'Start node s', hint: 'A node number from 0 to n − 1.' },
    { name: 'marked', label: 'Marked nodes', hint: 'Different node numbers, separated by commas; s may not be one of them.' },
  ],
  limits: `2–${S(MAX_N)} nodes, 1–${S(MAX_EDGES)} one-way edges with weight 1–20, 1 to n − 1 marked nodes. (The original allows 500 nodes, 10⁴ edges and weights up to 10⁶; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const edges = arcLines(raw['edges'], n.input);
    if (!edges.ok) return edges;
    const s = intValue(raw['s'], 's', 0, n.input - 1);
    if (!s.ok) return s;
    const marked = intList(raw['marked'], 'marked', { min: 1, max: n.input - 1, lo: 0, hi: n.input - 1 });
    if (!marked.ok) return marked;
    if (new Set(marked.input).size !== marked.input.length) return err('marked', 'Each marked node may be listed once.');
    if (marked.input.includes(s.input)) return err('marked', `The start node ${S(s.input)} may not be marked.`);
    return { ok: true, input: { n: n.input, edges: edges.input, s: s.input, marked: marked.input } };
  },
  oracle({ n, edges, s, marked }) {
    const d: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [a, b, w] of edges) d[a]![b] = Math.min(d[a]![b]!, w);
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i]![j] = Math.min(d[i]![j]!, d[i]![k]! + d[k]![j]!);
    const best = Math.min(...marked.map((t) => d[s]![t]!));
    return Number.isFinite(best) ? best : -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Bellman-Ford from s, then look at the marked nodes',
    idea: 'Relax every edge n − 1 times: after pass k every shortest path that uses at most k edges is known, and no shortest path needs more than n − 1 edges. Then take the smallest distance among the marked nodes.',
    watch: ['dist', 'pass', 'u', 'v', 'w', 'best'],
    listing: `function solve({ n, edges, s, marked }) {
  const dist = new Array(n).fill(Infinity);
  dist[s] = 0;
  let pass = 0;
  let u = 0;
  let v = 0;
  let w = 0;
  for (pass = 1; pass < n; pass++) {
    for ([u, v, w] of edges) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
      }
    }
  }
  let best = Infinity;
  for (v of marked) {
    best = Math.min(best, dist[v]);
  }
  if (best === Infinity) {
    return -1;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates dist, one distance per node, all Infinity.', 'Infinity means "not reached yet"; relaxing edges will lower the entries.', 'new Array(n).fill(Infinity) gives n numbers.', 'A large number such as 1e9 works too but can overflow sums in other languages.', 'Setting up single-source shortest paths.'),
      N(3, 'Sets the start node\'s distance to 0.', 'Reaching s from s costs nothing; every path grows from here.', 'A plain assignment into dist[s].', 'Leaving it Infinity would keep every distance Infinity.', 'Seeding a shortest-path search.'),
      N(4, 'Declares pass, the round counter.', 'Declared before the loop so the trace can show it.', 'Starts at 0; the loop sets it from 1.', 'let inside the for header would hide it from the trace.', 'Keeping loop variables visible for tracing.'),
      N(5, 'Declares u, the tail of the edge being relaxed.', 'Each edge is read into u, v and w.', 'Starts at 0 until the first edge.', 'Destructuring with const in the loop header would hide it.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares v, the head of the edge (and later a marked node).', 'The edge leads from u into v.', 'Starts at 0 until the first edge.', 'A second name for the marked loop would also work.', 'Keeping loop values visible for tracing.'),
      N(7, 'Declares w, the weight of the edge.', 'It is the cost of stepping from u to v.', 'Starts at 0 until the first edge.', 'Same reason as u.', 'Keeping loop values visible for tracing.'),
      N(8, 'Runs n − 1 passes over all the edges.', 'A shortest path visits each node at most once, so it has at most n − 1 edges.', 'pass counts from 1 to n − 1.', 'Stopping early when a pass changes nothing saves time on easy graphs.', 'The outer loop of Bellman-Ford.'),
      N(9, 'Takes each edge and names its tail, head and weight.', 'Every edge gets a chance to improve its head in every pass.', 'Array destructuring into u, v and w.', 'An index loop over edges works the same.', 'Scanning an edge list.'),
      N(10, 'Checks whether going through u gives v a shorter distance.', 'A shorter way to v is to reach u, then take this edge.', 'Adds w to dist[u] and compares; Infinity + w stays Infinity.', 'Math.min in one assignment does the same without a visible test.', 'The relaxation step of every shortest-path method.'),
      N(11, 'Lowers v\'s distance.', 'The path through u is the best one known for v so far.', 'Writes dist[u] + w into dist[v].', 'Also storing u as v\'s parent would let the path be printed.', 'Improving a distance.'),
      N(15, 'Starts best at Infinity, meaning no marked node reached.', 'Any reachable marked node will be smaller.', 'A plain assignment.', 'Starting at -1 would need extra checks in the minimum.', 'Starting a running minimum.'),
      N(16, 'Visits each marked node.', 'The answer is the closest of them.', 'for…of fills v with each marked node in turn.', 'Marking them in a Set would allow early stops in other methods.', 'Taking a minimum over a group of targets.'),
      N(17, 'Keeps the smaller of best and this node\'s distance.', 'The closest marked node wins.', 'Math.min of the two numbers.', 'An if with < does the same.', 'Updating a running minimum.'),
      N(19, 'Checks whether no marked node was reached.', 'Unreachable nodes keep Infinity, and the task asks for -1 then.', 'Compares best with Infinity.', 'Number.isFinite(best) reads the same.', 'Turning a "not found" sentinel into the required answer.'),
      N(20, 'Returns -1: no marked node can be reached from s.', 'Every marked node is in a part of the graph s cannot get to.', 'The literal -1, the agreed "no answer" value.', 'Throwing an error would not match the task.', 'Reporting "no path".'),
      N(22, 'Returns the shortest distance to a marked node.', 'All passes are done, so every distance is final.', 'best is a finite number here.', 'Returning the node too would answer "which one".', 'The end of a shortest-path search.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'n − 1 passes each relax all m edges; only the distance array is stored. Correct but slow when the graph is large.' },
  },
  optimal: {
    name: 'Dijkstra from s, stopping at the first marked node settled',
    idea: 'Dijkstra settles nodes in order of distance from s. So the first marked node it settles is the closest marked node, and the search can stop right there. If the search runs out of reachable nodes first, no marked node can be reached.',
    watch: ['adj', 'u', 'v', 'w', 'isMarked', 'dist', 'done', 'round', 'x', 'edge'],
    listing: `function solve({ n, edges, s, marked }) {
  const adj = Array.from({ length: n }, () => []);
  let u = 0;
  let v = 0;
  let w = 0;
  for ([u, v, w] of edges) {
    adj[u].push([v, w]);
  }
  const isMarked = new Array(n).fill(false);
  for (v of marked) {
    isMarked[v] = true;
  }
  const dist = new Array(n).fill(Infinity);
  const done = new Array(n).fill(false);
  dist[s] = 0;
  let round = 0;
  let x = 0;
  let edge = [];
  for (round = 0; round < n; round++) {
    u = -1;
    for (x = 0; x < n; x++) {
      if (!done[x] && dist[x] < Infinity && (u === -1 || dist[x] < dist[u])) {
        u = x;
      }
    }
    if (u === -1) {
      break;
    }
    if (isMarked[u]) {
      return dist[u];
    }
    done[u] = true;
    for (edge of adj[u]) {
      if (dist[u] + edge[1] < dist[edge[0]]) {
        dist[edge[0]] = dist[u] + edge[1];
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Creates an empty list of outgoing edges for every node.', 'Dijkstra needs each node\'s outgoing edges when that node is settled.', 'Array.from with a function gives n separate empty arrays.', 'fill([]) would share one array between all nodes, a classic bug.', 'Building adjacency lists for a weighted graph.'),
      N(3, 'Declares u, the tail of an edge and later the node being settled.', 'Declared before the loops so the trace can show it.', 'Starts at 0; the edge loop and the rounds set it.', 'Two separate names would be clearer but add another watched value.', 'Keeping loop values visible for tracing.'),
      N(4, 'Declares v, the head of an edge (and later a marked node).', 'Each edge is read into u, v and w.', 'Starts at 0 until the first edge.', 'Destructuring with const in the loop header would hide it.', 'Keeping loop values visible for tracing.'),
      N(5, 'Declares w, the weight of an edge.', 'It is stored with the head so Dijkstra can add it.', 'Starts at 0 until the first edge.', 'Same reason as v.', 'Keeping loop values visible for tracing.'),
      N(6, 'Takes each edge and names its tail, head and weight.', 'Every one-way edge goes into its tail\'s list only.', 'Array destructuring into u, v and w.', 'An index loop over edges works the same.', 'Loading a directed edge list.'),
      N(7, 'Adds [v, w] to u\'s outgoing list.', 'From u you can step to v at cost w; the edge is one-way, so v gets nothing.', 'push appends a small pair; repeated edges simply appear twice.', 'Keeping only the cheapest of repeated edges in a matrix is what an O(n²) matrix version does.', 'Storing a weighted directed edge.'),
      N(9, 'Creates isMarked, one false flag per node.', 'Checking "is this node a target?" must be instant when a node is settled.', 'new Array(n).fill(false).', 'A Set of marked nodes answers the same question.', 'Turning a list into a lookup table.'),
      N(10, 'Visits each marked node.', 'Each one must be flagged before the search starts.', 'for…of fills v with each marked node.', 'marked.forEach would hide the steps.', 'Filling a lookup table.'),
      N(11, 'Flags this node as a target.', 'Settling it later means the answer is found.', 'Sets isMarked[v] to true.', 'Storing its position in marked is not needed.', 'Marking members of a set.'),
      N(13, 'Creates dist, every node at Infinity.', 'Infinity means "not reached yet".', 'new Array(n).fill(Infinity).', 'A large number like 1e9 works but invites overflow in other languages.', 'Setting up single-source shortest paths.'),
      N(14, 'Marks every node as not settled.', 'A settled node\'s distance is final and is never lowered again.', 'An array of n false values.', 'A heap with lazy deletion replaces these flags on large inputs.', 'The settled set of Dijkstra\'s algorithm.'),
      N(15, 'Sets the start node\'s distance to 0.', 'The search grows outward from s.', 'A plain assignment.', 'Pushing s into a heap is the heap version of this line.', 'Seeding a shortest-path search.'),
      N(16, 'Declares round, the count of rounds.', 'Each round settles at most one node, so n rounds are enough.', 'Starts at 0; the for loop counts it.', 'A while (true) with the same exits works too.', 'Counting the rounds of array-based Dijkstra.'),
      N(17, 'Declares x, the node compared while picking u.', 'Declared before the loop so the trace can show it.', 'Starts at 0; the scan resets it.', 'let inside the for header would hide it.', 'Keeping loop variables visible for tracing.'),
      N(18, 'Declares edge, the outgoing edge being tried.', 'Each edge may lower the distance of its head.', 'Starts as an empty array.', 'for (const edge of …) would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(19, 'Runs up to n rounds, settling one node each time.', 'There are only n nodes to settle.', 'round counts from 0 to n − 1.', 'A heap loop "while the heap is not empty" is the large-input form.', 'The main loop of array-based Dijkstra.'),
      N(20, 'Resets u to -1: no node picked yet this round.', 'This round must choose afresh among unsettled nodes.', 'A plain assignment.', 'Starting u at the first unsettled node needs its own search.', 'Resetting a running minimum.'),
      N(21, 'Scans every node to find the closest unsettled one.', 'Dijkstra always settles the smallest known distance next.', 'x runs from 0 to n − 1.', 'A binary heap finds it in O(log n) instead of O(n).', 'Selecting a minimum by a linear scan.'),
      N(22, 'Checks whether x is unsettled, reached, and closer than the current pick.', 'Only reached, unsettled nodes are candidates; the smallest wins.', 'Three tests joined with &&; the last allows the first candidate when u is -1.', 'Allowing Infinity candidates would settle unreachable nodes for nothing.', 'Keeping the minimum of a filtered scan.'),
      N(23, 'Makes x the current pick.', 'It is the closest unsettled node seen so far.', 'A plain assignment u = x.', 'Storing its distance too would save a lookup.', 'Updating a running minimum.'),
      N(26, 'Checks whether no reachable node is left.', 'Every node s can reach is settled and none was marked.', 'u is still -1 after the scan.', 'Counting reached nodes would tell the same story.', 'Detecting an exhausted search.'),
      N(27, 'Leaves the rounds loop.', 'Nothing more can be settled, so no marked node is reachable.', 'break jumps to the line after the loop.', 'Returning -1 right here would skip the shared final line.', 'Stopping a search that ran out of work.'),
      N(29, 'Checks whether the node about to be settled is marked.', 'Nodes are settled in distance order, so the first marked one is the closest.', 'A lookup in isMarked.', 'Finishing the whole search and taking a minimum gives the same answer with more work.', 'Early exit in a best-first search.'),
      N(30, 'Returns the distance of this marked node.', 'No other marked node can be closer, since every unsettled node is at least this far.', 'dist[u] is final at this moment.', 'Returning u as well would name the closest target.', 'Answering as soon as the first target is settled.'),
      N(32, 'Settles u: its distance is final.', 'Every edge weight is positive, so no later path can be shorter.', 'Sets done[u] to true.', 'Negative weights would break this rule and need Bellman-Ford.', 'The greedy step of Dijkstra.'),
      N(33, 'Tries each edge leaving u.', 'A head may get a shorter distance through u.', 'for…of fills edge with [head, weight].', 'Indexing the list with a counter works the same.', 'Relaxing the edges of a settled node.'),
      N(34, 'Checks whether going through u is shorter for the head.', 'Reach u, then take this edge: that is a new candidate distance.', 'dist[u] + edge[1] compared with dist[edge[0]].', 'Math.min in one assignment hides the test.', 'The relaxation step of Dijkstra.'),
      N(35, 'Lowers the head\'s distance.', 'The path through u is now the best known way there.', 'Writes the new sum into dist[edge[0]].', 'A heap version would also push the new pair here.', 'Improving a distance.'),
      N(39, 'Returns -1: no marked node is reachable.', 'The search ended without settling any marked node.', 'The literal -1, reached only through the break.', 'Returning Infinity would not match the task.', 'Reporting "no path".'),
    ],
    complexity: { time: 'O(n² + m)', space: 'O(n + m)', reason: 'Each of at most n rounds scans the n nodes to pick the closest, and every edge is relaxed once when its tail is settled. A binary heap makes it O((n + m) log n).' },
  },
  teaching: {
    statement: 'A directed graph has n nodes and weighted one-way edges (weights are positive; the same pair may be joined more than once). You start at node s, and some other nodes are marked. Find the length of the shortest path from s to any marked node, or return -1 if none of them can be reached.',
    inputFormat: 'n: the number of nodes (numbered from 0). edges: one "from to weight" per line. s: the start node. marked: the marked nodes, separated by commas.',
    outputFormat: 'One whole number: the shortest distance from s to the nearest marked node, or -1 when no marked node is reachable.',
    intuition: 'This is a single-source shortest-path question with many possible destinations. Run Dijkstra from s: nodes come out in order of distance, so the first marked node that comes out is the answer.',
    bruteForce: 'Bellman-Ford relaxes every edge n − 1 times, then the smallest distance among the marked nodes is taken: O(n · m) time, O(n) memory.',
    optimal: 'Dijkstra from s with an early stop at the first marked node settled: O(n² + m) with a linear scan (good for dense graphs), O((n + m) log n) with a heap.',
    edgeCases: ['A single edge from s to the only marked node.', 'Marked nodes that only point towards s: edges are one-way, so they stay unreachable and the answer is -1.', 'The graph may be disconnected; marked nodes in another part are ignored.', 'Repeated edges between the same pair: the cheaper one decides.'],
    mistakes: ['Treating the edges as two-way.', 'Returning the distance to the first marked node in the input list instead of the nearest one.', 'Using BFS, which counts edges and ignores weights.', 'Returning Infinity (or a huge number) instead of -1 when nothing is reachable.'],
    hints: ['Which algorithm finds shortest distances from one node when every weight is positive?', 'In what order does that algorithm finalise nodes, and what does that mean for the first marked node it finalises?'],
    interview: 'Clarify that edges are directed and weights positive. Say Dijkstra from s, then point out the early exit at the first marked node. Mention the alternative of reversing the edges and starting from all marked nodes at once, which gives the same answer.',
  },
  examples: [
    { name: 'Longer route is cheaper', raw: { n: '5', edges: '0 1 9\n0 2 2\n2 3 3\n3 1 1\n1 4 2', s: '0', marked: '1, 4' }, why: 'Node 1 is one hop away at cost 9, but 0 → 2 → 3 → 1 costs only 6, which beats node 4 at 8.' },
    { name: 'Edges point the wrong way', raw: { n: '4', edges: '1 0 3\n0 2 5', s: '0', marked: '1, 3' }, why: 'Node 1 only has an edge into s and node 3 has no edges, so no marked node is reachable: -1.' },
    { name: 'One edge', raw: { n: '2', edges: '0 1 7', s: '0', marked: '1' }, why: 'The smallest graph: a single edge straight to the only marked node.' },
    { name: 'Repeated edge, split graph', raw: { n: '6', edges: '0 1 8\n0 1 3\n1 2 4\n4 5 1', s: '0', marked: '5, 2' }, why: 'The cheaper of the two 0 → 1 edges is used (3 + 4 = 7); node 5 sits in a separate part of the graph.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const m = randInt(rand, 1, rand() < 0.3 ? 3 : MAX_EDGES);
    const top = rand() < 0.5 ? 9 : 20;
    const lines: string[] = [];
    for (let i = 0; i < m; i++) {
      const u = randInt(rand, 0, n - 1);
      const v = (u + randInt(rand, 1, n - 1)) % n;
      lines.push(`${S(u)} ${S(v)} ${S(randInt(rand, 1, top))}`);
    }
    const s = randInt(rand, 0, n - 1);
    const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== s && rand() < 0.4);
    const marked = others.length > 0 ? others : [(s + 1) % n];
    return { n: S(n), edges: lines.join('\n'), s: S(s), marked: marked.join(', ') };
  },
});
