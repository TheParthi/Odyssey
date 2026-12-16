import type { Parsed, Viz } from '../../../types.js';
import { type Edge, adjNotes, edgePairs, edgeText, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const MAX_EDGES = 8;
const MAX_QUERIES = 4;

type Query = [number, number, number];

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly queries: Query[];
}

const header = solveNote(
  'returns, for every query [start, end, node], the node on the start–end path that lies closest to node',
  'n (the node count), edges (the tree) and queries (the [start, end, node] triples)',
  'A plain function is enough; the neighbour lists are built inside it from the edge list.',
  'Finding where a side road meets a main route: the junction on a fixed route nearest to a place.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = list(v['dist']);
  const depth = list(v['depth']);
  const shown = dist.length === input.n ? dist : depth.length === input.n ? depth : [];
  const marked = list(v['path']).length > 0 ? list(v['path']) : [v['c1'], v['c2'], v['c3']].flatMap((c) => (typeof c === 'number' ? [c] : []));
  return graphViz(input.n, input.edges, {
    current: at(v['x']) ?? at(v['a']) ?? at(v['best']),
    settled: marked,
    frontier: list(v['queue']),
    frontierLabel: 'Queue',
    dist: shown.length === input.n ? shown.map((d) => (d >= 0 ? d : null)) : undefined,
  });
}

/** Independent answer: all-pairs distances by Floyd–Warshall, then the path is every x with d(s,x) + d(x,e) = d(s,e). */
function oracleAnswer({ n, edges, queries }: In): number[] {
  const d: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : 1e9)));
  for (const [u, w] of edges) {
    (d[u] as number[])[w] = 1;
    (d[w] as number[])[u] = 1;
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const via = (d[i]?.[k] ?? 1e9) + (d[k]?.[j] ?? 1e9);
        if (via < (d[i]?.[j] ?? 1e9)) (d[i] as number[])[j] = via;
      }
    }
  }
  const dd = (a: number, b: number): number => d[a]?.[b] ?? 1e9;
  return queries.map(([s, e, x]) => {
    let best = -1;
    for (let y = 0; y < n; y++) {
      if (dd(s, y) + dd(y, e) !== dd(s, e)) continue;
      if (best === -1 || dd(y, x) < dd(best, x)) best = y;
    }
    return best;
  });
}

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('queries', 'Enter at least one query, written as three node numbers: start end node.');
  if (parts.length > MAX_QUERIES) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_QUERIES)}.`);
  const out: Query[] = [];
  for (const p of parts) {
    const m = /^(\d+)[\s,]+(\d+)[\s,]+(\d+)$/.exec(p);
    if (m === null) return err('queries', `"${p}" is not a query. Write three node numbers, start end node, like 0 3 2.`);
    const q: Query = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (q.some((x) => x >= n)) return err('queries', `"${p}": nodes are numbered 0 to ${S(n - 1)}.`);
    out.push(q);
  }
  return { ok: true, input: out };
}

export const closestNodeToPathInTree = problem<In, number[]>({
  id: 'closest-node-to-path-in-tree',
  title: 'Closest Node to Path In Tree',
  source: restCredit(687, 'Closest Node to Path In Tree', [
    tufPage('closest-node-to-path-in-tree', 'Closest Node to Path In Tree'),
    doocs(2277, 'Closest Node to Path in Tree'),
    leetcode('closest-node-to-path-in-tree', 2277, 'Closest Node to Path in Tree'),
  ]),
  family: 'graph',
  catalogueIds: ['t0687'],
  fields: [
    { name: 'edges', label: 'Tree edges', hint: `Pairs like 0-1, 1-2, commas or new lines between them. With k edges the nodes are 0 to k. Up to ${S(MAX_EDGES)} edges; empty means a single node 0.`, multiline: true },
    { name: 'queries', label: 'Queries', hint: `Each query is three node numbers "start end node", queries separated by semicolons or new lines. 1 to ${S(MAX_QUERIES)}.`, multiline: true },
  ],
  limits: `0–${S(MAX_EDGES)} undirected edges forming one tree on nodes 0 to (number of edges); 1–${S(MAX_QUERIES)} queries. (The original allows up to 1000 nodes and 1000 queries; this size keeps every search visible.)`,
  parse(raw): Parsed<In> {
    const text = (raw['edges'] ?? '').trim();
    const count = text === '' ? 0 : text.split(/[,;\n]+/).filter((p) => p.trim().length > 0).length;
    if (count > MAX_EDGES) return err('edges', `${S(count)} edges is over the limit of ${S(MAX_EDGES)}.`);
    const n = count + 1;
    const e = edgePairs(raw['edges'], 'edges', n, { maxEdges: MAX_EDGES, directed: false });
    if (!e.ok) return e;
    const nb: number[][] = Array.from({ length: n }, () => []);
    for (const [u, w] of e.input) {
      nb[u]?.push(w);
      nb[w]?.push(u);
    }
    const seen = new Set<number>([0]);
    const todo = [0];
    while (todo.length > 0) {
      const x = todo.pop() as number;
      for (const y of nb[x] ?? []) {
        if (!seen.has(y)) {
          seen.add(y);
          todo.push(y);
        }
      }
    }
    if (seen.size !== n) {
      const lost = Array.from({ length: n }, (_, i) => i).find((i) => !seen.has(i)) ?? 0;
      return err('edges', `These edges do not form one tree: node ${S(lost)} cannot be reached from node 0 (so some other pair closes a loop).`);
    }
    const q = parseQueries(raw['queries'], n);
    if (!q.ok) return q;
    return { ok: true, input: { n, edges: e.input, queries: q.input } };
  },
  oracle: oracleAnswer,
  format: (o) => `[${o.join(', ')}]`,
  pic,
  brute: {
    name: 'Trace the path, then measure from node',
    idea: 'For each query, search from start to record every node\'s parent, walk back from end to list the path, then search from node to get every distance and pick the path node with the smallest one. Two full searches per query.',
    watch: ['start', 'end', 'node', 'x', 'y', 'par', 'queue', 'path', 'dist', 'p', 'best', 'answer'],
    listing: `function solve({ n, edges, queries }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const answer = [];
  let par = [];
  let dist = [];
  let queue = [];
  let path = [];
  let x = 0;
  let best = 0;
  for (const [start, end, node] of queries) {
    par = new Array(n).fill(-2);
    par[start] = -1;
    queue = [start];
    while (queue.length > 0) {
      x = queue.shift();
      for (const y of adj[x]) {
        if (par[y] === -2) {
          par[y] = x;
          queue.push(y);
        }
      }
    }
    path = [end];
    while (path[path.length - 1] !== start) {
      path.push(par[path[path.length - 1]]);
    }
    dist = new Array(n).fill(-1);
    dist[node] = 0;
    queue = [node];
    while (queue.length > 0) {
      x = queue.shift();
      for (const y of adj[x]) {
        if (dist[y] === -1) {
          dist[y] = dist[x] + 1;
          queue.push(y);
        }
      }
    }
    best = path[0];
    for (const p of path) {
      if (dist[p] < dist[best]) {
        best = p;
      }
    }
    answer.push(best);
  }
  return answer;
}`,
    notes: [
      header,
      ...adjNotes(2),
      N(7, 'Creates the empty answer list.', 'One answer is produced per query, in query order.', 'An empty array that each query pushes onto.', 'Pre-sizing with new Array(m) works too; push keeps the order obvious.', 'Collecting one result per query in a batch-query problem.'),
      N(8, 'Declares par, the parent of each node as seen from start.', 'Walking parents back from end spells out the start–end path.', 'It is refilled for every query, so it is declared once here.', 'A Map would work; an array indexed by node is simpler for 0..n−1.', 'Recording a search tree so a path can be rebuilt later.'),
      N(9, 'Declares dist, the distance of each node from the query node.', 'The closest path node is the one with the smallest distance.', 'Refilled for every query by a second search.', 'Computing distances from node only once per query avoids repeated searches per path node.', 'Measuring how far every place is from one source.'),
      N(10, 'Declares the queue shared by both searches.', 'Breadth-first search takes nodes in the order they were found.', 'Each search resets it to its own starting node.', 'A stack (depth-first) gives parents too; a queue also gives distances in order.', 'The waiting line of any breadth-first search.'),
      N(11, 'Declares path, the nodes from end back to start.', 'The answer must be one of these nodes.', 'Built fresh for every query by following parents.', 'Storing the path from start instead would need a reverse; order does not matter here.', 'Rebuilding a route from a parent table.'),
      N(12, 'Declares x, the node being taken off the queue.', 'Both searches need a name for the node whose neighbours are being looked at.', 'Declared before the loops so every step can show it.', 'A const inside each loop would hide it from the step display.', 'The current node of a graph search.'),
      N(13, 'Declares best, the closest path node found so far.', 'The scan over the path keeps the smallest distance seen.', 'Starts at 0 and is reset for every query.', 'Tracking the best distance separately would also work; looking it up in dist is enough.', 'A running minimum over candidates.'),
      N(14, 'Takes the queries one at a time, naming the three numbers.', 'Each query is answered on its own from scratch.', 'Destructuring the triple gives start, end and node.', 'Sharing work between queries is what the faster method does; this one does not.', 'Answering a batch of independent questions.'),
      N(15, 'Marks every node as not yet reached (-2).', 'A fresh search from start needs a clean parent table.', 'fill(-2) uses a value no real parent or the root marker can have.', 'A separate visited array would work; one array does both jobs.', 'Resetting search state before each run.'),
      N(16, 'Gives start the parent -1, meaning "the root of this search".', 'start is where the path ends when walked backwards.', '-1 is different from -2 so start counts as reached.', 'Using start itself as its parent would make the walk loop forever.', 'Marking the source of a search tree.'),
      N(17, 'Puts start in the queue.', 'The search spreads outward from start.', 'A one-element array.', 'Nothing else needs to be queued first.', 'Seeding a breadth-first search.'),
      N(18, 'Keeps searching while nodes wait in the queue.', 'Every node of the tree must get a parent.', 'The queue empties once every node has been taken.', 'Stopping early when end is found would save time; the plain version searches everything.', 'The main loop of breadth-first search.'),
      N(19, 'Takes the next node off the front of the queue.', 'Nodes are expanded in the order they were reached.', 'shift removes and returns the first element.', 'An index pointer into the array avoids the O(n) shift; with tiny inputs shift is clearer.', 'Dequeuing in a breadth-first search.'),
      N(20, 'Looks at each neighbour y of x.', 'Unreached neighbours get x as their parent.', 'adj[x] lists the neighbours in edge order.', 'An adjacency matrix would scan all n nodes instead.', 'Expanding a node in any graph search.'),
      N(21, 'Checks whether y has not been reached yet.', 'Each node gets exactly one parent, from the first time it is reached.', '-2 still means "never reached".', 'Checking y !== par[x] works in a tree too, but this test works in any graph.', 'Avoiding revisits in a graph search.'),
      N(22, 'Records x as the parent of y.', 'Following parents from end must lead back to start.', 'A plain assignment into the table.', 'Storing the whole path to y would cost much more memory.', 'Building a breadth-first search tree.'),
      N(23, 'Queues y so its neighbours are looked at later.', 'The search must spread past y.', 'push adds to the back of the queue.', 'Adding to the front would make the search depth-first.', 'Enqueuing in a breadth-first search.'),
      N(27, 'Starts the path at end.', 'Walking parents from end reaches start.', 'A one-element array.', 'Starting from start would need a search towards end instead.', 'Rebuilding a route backwards from its last stop.'),
      N(28, 'Keeps walking while the last node on the path is not start.', 'The path is complete once start is reached.', 'path[path.length - 1] is the node added most recently.', 'Testing the parent for -1 works too; comparing with start reads more clearly.', 'Following a parent chain to its root.'),
      N(29, 'Appends the parent of the last node to the path.', 'Each parent is one step closer to start.', 'par gives the node one step nearer to start.', 'Recursion could rebuild the path in forward order; order does not matter here.', 'Reconstructing a path from a parent table.'),
      N(31, 'Marks every node as unmeasured (-1).', 'A fresh search from node needs clean distances.', 'fill(-1) means "not reached yet".', 'Infinity would also work but prints less clearly.', 'Resetting distances before a search.'),
      N(32, 'Gives node the distance 0.', 'node is the place every distance is measured from.', 'A single assignment.', 'Nothing else is at distance 0.', 'Seeding a distance search.'),
      N(33, 'Puts node in the queue.', 'The second search spreads outward from node.', 'The queue is reused from the first search.', 'A second queue variable would also work.', 'Seeding a breadth-first search.'),
      N(34, 'Keeps searching while nodes wait in the queue.', 'Every node needs its distance from node.', 'The queue empties when all nodes are measured.', 'Only path nodes matter, but measuring everything is simplest.', 'The main loop of breadth-first search.'),
      N(35, 'Takes the next node off the front of the queue.', 'Nodes come out in order of distance.', 'shift returns the first element.', 'An index pointer avoids the shift cost on big inputs.', 'Dequeuing in a breadth-first search.'),
      N(36, 'Looks at each neighbour y of x.', 'An unmeasured neighbour is one step farther than x.', 'adj[x] in edge order.', 'Scanning all nodes would cost O(n) per node.', 'Expanding a node in a distance search.'),
      N(37, 'Checks whether y has no distance yet.', 'Only the first time a node is reached gives its true distance.', '-1 means "not measured yet".', 'In a tree, skipping the parent works too.', 'Avoiding revisits in a breadth-first search.'),
      N(38, 'Sets y one step farther than x.', 'Breadth-first search reaches each node by a shortest route.', 'One more than the distance of x.', 'Edges have no weights, so +1 is exact.', 'Unweighted shortest distances.'),
      N(39, 'Queues y for a later visit.', 'Its own neighbours must be measured too.', 'push to the back.', 'The order keeps distances non-decreasing in the queue.', 'Enqueuing in a breadth-first search.'),
      N(43, 'Starts best at the first path node, end.', 'Some path node must be the answer, so any one is a fair start.', 'path[0] is the end node itself.', 'Starting with -1 would need an extra check in the loop.', 'Seeding a running minimum with a real candidate.'),
      N(44, 'Looks at every node p on the path.', 'The answer is the path node nearest to node.', 'for … of walks the path array.', 'Walking from start or from end gives the same minimum.', 'Scanning candidates for a minimum.'),
      N(45, 'Checks whether p is closer to node than the best so far.', 'Only a strictly smaller distance improves the answer.', 'Compares two entries of dist.', 'In a tree the closest path node is unique, so ties never happen.', 'Updating a running minimum.'),
      N(46, 'Makes p the best path node.', 'It is the closest seen so far.', 'A plain assignment.', 'Storing its distance too would save a lookup.', 'Recording a new minimum.'),
      N(49, 'Adds this query\'s answer to the list.', 'Answers are returned in query order.', 'push appends best.', 'Writing answer[k] with a counter would do the same.', 'Collecting batch-query results.'),
      N(51, 'Returns one answer per query.', 'Every query has been handled.', 'The list is in the same order as the queries.', 'Returning a Map from query to answer would lose duplicates.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(m·n)', space: 'O(n)', reason: 'Each of the m queries runs two breadth-first searches and one path walk, each O(n) on a tree; the lists, parents, distances and path take O(n) memory.' },
  },
  optimal: {
    name: 'Root once, then three common ancestors per query',
    idea: 'Root the tree at 0 and record every node\'s parent and depth once. For a query, take the lowest common ancestors of (start, end), (start, node) and (end, node): the deepest of the three is where node\'s route joins the start–end path.',
    watch: ['x', 'y', 'par', 'depth', 'queue', 'a', 'b', 'start', 'end', 'node', 'c1', 'c2', 'c3', 'best', 'answer'],
    listing: `function solve({ n, edges, queries }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const par = new Array(n).fill(-2);
  const depth = new Array(n).fill(0);
  par[0] = -1;
  const queue = [0];
  let x = 0;
  while (queue.length > 0) {
    x = queue.shift();
    for (const y of adj[x]) {
      if (par[y] === -2) {
        par[y] = x;
        depth[y] = depth[x] + 1;
        queue.push(y);
      }
    }
  }
  function lca(a, b) {
    while (depth[a] > depth[b]) {
      a = par[a];
    }
    while (depth[b] > depth[a]) {
      b = par[b];
    }
    while (a !== b) {
      a = par[a];
      b = par[b];
    }
    return a;
  }
  const answer = [];
  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  let best = 0;
  for (const [start, end, node] of queries) {
    c1 = lca(start, end);
    c2 = lca(start, node);
    c3 = lca(end, node);
    best = c1;
    if (depth[c2] > depth[best]) {
      best = c2;
    }
    if (depth[c3] > depth[best]) {
      best = c3;
    }
    answer.push(best);
  }
  return answer;
}`,
    notes: [
      header,
      ...adjNotes(2),
      N(7, 'Marks every node as not yet reached (-2) in the parent table.', 'Rooting the tree needs each node\'s parent towards node 0.', 'fill(-2) is a value no real parent can have.', 'A separate visited array would also work; one array does both jobs.', 'Preparing to root a tree given as an edge list.'),
      N(8, 'Creates depth, the number of edges from node 0 to each node.', 'Common ancestors are found by lifting the deeper node first, and the answer is the deepest ancestor.', 'Filled with 0; the search sets the real values.', 'Distances from node 0 are exactly depths once 0 is the root.', 'Any rooted-tree question that compares levels.'),
      N(9, 'Gives node 0 the parent -1: it is the root.', 'Every climb stops at the root, which has no parent.', '-1 differs from -2, so the root counts as reached.', 'Any node could be the root; 0 always exists.', 'Choosing a root for an unrooted tree.'),
      N(10, 'Puts the root in the queue.', 'The rooting search spreads out from node 0.', 'A one-element array.', 'A depth-first search would root the tree just as well.', 'Seeding a breadth-first search.'),
      N(11, 'Declares x, the node being expanded.', 'Every step of the search can then show which node it is on.', 'Declared before the loop.', 'A const inside the loop would hide it between passes.', 'The current node of a graph search.'),
      N(12, 'Keeps going while nodes wait in the queue.', 'Every node needs its parent and depth, once.', 'The queue empties when every node is done.', 'This runs once for all queries, unlike the brute force.', 'The main loop of breadth-first search.'),
      N(13, 'Takes the next node off the front of the queue.', 'Parents are always handled before their children.', 'shift returns the first element.', 'An index pointer avoids the shift cost on big inputs.', 'Dequeuing in a breadth-first search.'),
      N(14, 'Looks at each neighbour y of x.', 'An unreached neighbour is a child of x in the rooted tree.', 'adj[x] in edge order.', 'In a tree the only reached neighbour is x\'s own parent.', 'Expanding a node.'),
      N(15, 'Checks whether y has no parent yet.', 'The parent of x is also a neighbour and must not become its child.', '-2 means "never reached".', 'Comparing with par[x] works in a tree as well.', 'Avoiding revisits in a graph search.'),
      N(16, 'Records x as the parent of y.', 'Climbing towards the root uses these links.', 'A plain assignment.', 'Binary lifting would also store the 2nd, 4th, 8th … ancestors.', 'Building a rooted tree from an unrooted one.'),
      N(17, 'Sets y one level below x.', 'Climbs need to know which node is deeper.', 'One more than the depth of x.', 'Recomputing depth by climbing each time would cost O(h).', 'Labelling levels of a rooted tree.'),
      N(18, 'Queues y for a later visit.', 'Its children still need parents and depths.', 'push to the back.', 'The order guarantees a parent is done before its children.', 'Enqueuing in a breadth-first search.'),
      N(22, 'Declares lca, which returns the lowest common ancestor of a and b.', 'The answer of a query is the deepest of three such ancestors.', 'It climbs parent links; a and b are its own copies, so changing them is safe.', 'Binary lifting answers the same question in O(log n) climbs.', 'Any question about where two routes in a tree meet.'),
      N(23, 'Lifts a while it is deeper than b.', 'The two nodes must stand on the same level before they can meet.', 'Compares depths before each climb.', 'Swapping so a is always the deeper one would need a third variable.', 'The levelling step of a lowest-common-ancestor search.'),
      N(24, 'Moves a up to its parent.', 'One level closer to b\'s level.', 'par gives the parent.', 'Jumping several levels at once is what binary lifting adds.', 'Climbing a rooted tree.'),
      N(26, 'Lifts b while it is deeper than a.', 'Either node may have been the deeper one.', 'Same test with the roles swapped.', 'At most one of these two loops ever runs.', 'The levelling step of a lowest-common-ancestor search.'),
      N(27, 'Moves b up to its parent.', 'One level closer to a\'s level.', 'par gives the parent.', 'Same as the line for a, mirrored.', 'Climbing a rooted tree.'),
      N(29, 'Climbs both together while they are different nodes.', 'At equal depth, they meet exactly at their lowest common ancestor.', 'Stops as soon as a and b are the same node.', 'Climbing only one of them could step past the meeting point.', 'The meeting step of a lowest-common-ancestor search.'),
      N(30, 'Moves a up one level.', 'Both must climb in step to stay level.', 'par gives the parent.', 'Order between the two climbs does not matter.', 'Climbing in lockstep.'),
      N(31, 'Moves b up one level.', 'Keeps b level with a.', 'par gives the parent.', 'Same as the line above, for b.', 'Climbing in lockstep.'),
      N(33, 'Returns the meeting node, the lowest common ancestor.', 'a and b are now the same node.', 'Either of them would do.', 'Returning its depth too would save a lookup later.', 'The end of a lowest-common-ancestor search.'),
      N(35, 'Creates the empty answer list.', 'One answer per query, in order.', 'An empty array, filled by push.', 'Pre-sizing works too.', 'Collecting batch-query results.'),
      N(36, 'Declares c1, the meeting point of start and end.', 'It is the top of the start–end path.', 'Declared before the loop so it shows in every step.', 'A const inside the loop would be hidden between queries.', 'Naming the parts of a formula before using them.'),
      N(37, 'Declares c2, the meeting point of start and node.', 'It is a candidate for where node\'s route joins the path.', 'Declared before the loop.', 'The three ancestors could be kept in an array instead.', 'Naming the parts of a formula before using them.'),
      N(38, 'Declares c3, the meeting point of end and node.', 'It is the other candidate for the joining point.', 'Declared before the loop.', 'The three ancestors could be kept in an array instead.', 'Naming the parts of a formula before using them.'),
      N(39, 'Declares best, the deepest of the three ancestors.', 'That deepest one is the answer.', 'Set for every query.', 'Math.max on depths would give the depth, not the node.', 'A running maximum over candidates.'),
      N(40, 'Takes the queries one at a time.', 'Each query needs only three ancestor climbs now.', 'Destructuring names start, end and node.', 'The rooting work above is shared by every query.', 'Answering many questions after one preparation pass.'),
      N(41, 'Finds where start and end meet.', 'The path from start to end runs up to c1 and down again.', 'A call to the lca helper above.', 'Nothing cheaper finds the top of the path.', 'Splitting a tree path at its highest point.'),
      N(42, 'Finds where start and node meet.', 'If node hangs off the start side of the path, this is the joining point.', 'A call to the lca helper above.', 'Comparing the three ancestors avoids any case analysis.', 'Locating where two routes split.'),
      N(43, 'Finds where end and node meet.', 'If node hangs off the end side, this is the joining point.', 'A call to the lca helper above.', 'Comparing the three ancestors avoids any case analysis.', 'Locating where two routes split.'),
      N(44, 'Starts best at c1.', 'If node hangs above the path\'s top, c1 itself is the answer.', 'A plain assignment.', 'Any of the three is a fair start.', 'Seeding a running maximum with a real candidate.'),
      N(45, 'Checks whether c2 is deeper than the best so far.', 'The deepest of the three ancestors lies on the path and nearest to node.', 'Compares depths.', 'Two of the three are always equal, so ties never matter.', 'Updating a running maximum.'),
      N(46, 'Makes c2 the best.', 'It is deeper, so it is where node\'s route meets the path.', 'A plain assignment.', 'Storing its depth would save a lookup.', 'Recording a new maximum.'),
      N(48, 'Checks whether c3 is deeper than the best so far.', 'node may join the path on the end side instead.', 'Compares depths.', 'Same rule as for c2.', 'Updating a running maximum.'),
      N(49, 'Makes c3 the best.', 'It is the deepest of the three, so it is the answer.', 'A plain assignment.', 'Storing its depth would save a lookup.', 'Recording a new maximum.'),
      N(51, 'Adds this query\'s answer to the list.', 'Answers go out in query order.', 'push appends best.', 'An indexed write would also work.', 'Collecting batch-query results.'),
      N(53, 'Returns one answer per query.', 'Every query has been handled.', 'Same order as the queries.', 'Returning depths too would be a different question.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n + m·h)', space: 'O(n)', reason: 'One breadth-first search sets parents and depths in O(n); each query climbs at most the height h three times. Binary lifting would make each climb O(log n).' },
  },
  teaching: {
    statement: 'A tree has n nodes numbered 0 to n − 1, joined by n − 1 undirected edges. Each query names three nodes: start, end and node. Among the nodes on the unique route from start to end (both included), find the one with the fewest edges to node. Answer every query.',
    inputFormat: 'edges: the tree as pairs like 0-1, 1-2 (with k edges the nodes are 0 to k). queries: triples "start end node", one per line or separated by semicolons.',
    outputFormat: 'A list with one node number per query, in the order the queries were given.',
    intuition: 'Root the tree anywhere. The start–end path climbs from start to their common ancestor and comes down to end. node\'s own route to that path joins it at the deepest of three meeting points: lca(start, end), lca(start, node) and lca(end, node). In a tree that joining point is unique, so there are no ties.',
    bruteForce: 'Per query, search from start to get parents, rebuild the path from end, search from node to get distances, and take the path node with the smallest distance: O(n) per query, O(m·n) in all.',
    optimal: 'Root the tree once (parents and depths, O(n)); then each query is three lowest-common-ancestor climbs and a comparison of depths: O(h) per query, or O(log n) with binary lifting.',
    edgeCases: ['A single node: every query is 0 0 0 and the answer is 0.', 'start = end: the path is one node, so that node is the answer whatever node is.', 'node already lies on the path: it is its own answer (distance 0).', 'start, end or node may be the root of the chosen rooting.'],
    mistakes: ['Taking the shallowest of the three ancestors instead of the deepest.', 'Forgetting that start and end themselves are on the path.', 'Walking only from start upwards and missing the part of the path that comes down to end.'],
    hints: ['Root the tree. What does the start–end path look like in terms of their common ancestor?', 'Where does the route from node first touch the path, and how do lca(start, node) and lca(end, node) tell you?'],
    interview: 'Clarify that the graph is a tree, so every route is unique and the closest node has no ties. Give the two-searches-per-query baseline, then the three-LCA rule; mention binary lifting for O(log n) per query when n and m are large.',
  },
  examples: [
    { name: 'Joins on either side of the path', raw: { edges: '0-1, 1-2, 1-3, 3-4, 0-5', queries: '2 5 4; 5 2 4; 4 4 0' }, why: 'node 4 joins the 2–5 path at 1 (deepest ancestor is lca(start, node)); swapping start and end makes lca(end, node) the deepest; a one-node path answers itself.' },
    { name: 'Single node', raw: { edges: '', queries: '0 0 0' }, why: 'The smallest tree: the only node is the answer.' },
    { name: 'Node already on a chain', raw: { edges: '0-1, 1-2, 2-3', queries: '0 3 2; 3 1 0' }, why: 'node 2 lies on the 0–3 path, so it is its own answer; node 0 is past the end of the 3–1 path, so the nearest path node is 1.' },
    { name: 'Branch hanging off the top', raw: { edges: '2-0, 0-1, 1-3, 1-4, 0-5', queries: '3 4 2; 5 3 4' }, why: 'node 2 sits above the 3–4 path, so the path\'s top (1) is the answer; node 4 joins the 5–3 path at 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_EDGES + 1);
    const label = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = label[i] as number;
      label[i] = label[j] as number;
      label[j] = t;
    }
    const edges: Edge[] = [];
    for (let i = 1; i < n; i++) {
      const p = randInt(rand, Math.max(0, i - 3), i - 1);
      edges.push(rand() < 0.5 ? [label[i] as number, label[p] as number] : [label[p] as number, label[i] as number]);
    }
    const m = randInt(rand, 1, MAX_QUERIES);
    const qs = Array.from({ length: m }, () => `${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))}`);
    return { edges: edgeText(edges), queries: qs.join('; ') };
  },
});
