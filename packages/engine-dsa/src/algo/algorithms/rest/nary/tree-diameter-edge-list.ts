import type { Parsed, Viz } from '../../../types.js';
import { type Edge, type GraphIn, edgePairs, edgeText, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const MAX_EDGES = 9;

const header = solveNote(
  'returns the number of edges on the longest path between any two nodes of the tree',
  'n (the node count, one more than the edges) and edges (the [u, v] pairs)',
  'A plain function is enough; the neighbour lists are built inside it from the edge list.',
  'Finding the two farthest-apart points of a cable network, a road tree or a family chart.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function draw(v: Readonly<Record<string, unknown>>, input: GraphIn, onEdge: boolean): Viz {
  const dist = list(v['dist']);
  const building = dist.length === 0;
  const u = building ? at(v['a']) : at(v['x']);
  const w = building ? at(v['b']) : at(v['y']);
  return graphViz(input.n, input.edges, {
    current: building ? null : at(v['x']),
    settled: dist.flatMap((d, i) => (d >= 0 ? [i] : [])),
    frontier: list(v['queue']),
    frontierLabel: 'Queue',
    dist: dist.length === input.n ? dist.map((d) => (d >= 0 ? d : null)) : undefined,
    edge: (building || onEdge) && u !== null && w !== null ? [u, w] : null,
  });
}

const pic = (v: Readonly<Record<string, unknown>>, input: GraphIn): Viz => draw(v, input, false);

/** Independent answer: one depth-first pass, longest bend through each node from its two deepest branches. */
function oracleDiameter(n: number, edges: ReadonlyArray<Edge>): number {
  const nb: number[][] = Array.from({ length: n }, () => []);
  for (const [u, w] of edges) {
    nb[u]?.push(w);
    nb[w]?.push(u);
  }
  let answer = 0;
  const down = (node: number, from: number): number => {
    let first = 0;
    let second = 0;
    for (const c of nb[node] ?? []) {
      if (c === from) continue;
      const d = down(c, node) + 1;
      if (d > first) {
        second = first;
        first = d;
      } else if (d > second) second = d;
    }
    answer = Math.max(answer, first + second);
    return first;
  };
  down(0, -1);
  return answer;
}

export const treeDiameterEdgeList = problem<GraphIn, number>({
  id: 'tree-diameter-edge-list',
  title: 'Tree Diameter',
  source: restCredit(316, 'Tree Diameter', [
    tufPage('tree-diameter', 'Tree Diameter'),
    doocs(1245, 'Tree Diameter'),
    page('CSES Problem Set: "Tree Diameter" (same idea, different input form)', 'https://cses.fi/problemset/task/1131', 'related'),
    leetcode('tree-diameter', 1245, 'Tree Diameter'),
  ]),
  family: 'graph',
  catalogueIds: ['t0316'],
  fields: [
    { name: 'edges', label: 'Edges', hint: `Pairs like 0-1, 1-2, commas or new lines between them. With k edges the nodes are 0 to k. Up to ${S(MAX_EDGES)} edges; empty means a single node.`, multiline: true },
  ],
  limits: `0–${S(MAX_EDGES)} undirected edges forming one tree on nodes 0 to (number of edges); no self-loops or repeats. (The original allows up to 10⁴ nodes; ten keeps every search visible.)`,
  parse(raw): Parsed<GraphIn> {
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
    return { ok: true, input: { n, edges: e.input } };
  },
  oracle: ({ n, edges }) => oracleDiameter(n, edges),
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Search from every node',
    idea: 'Run a breadth-first search from each node in turn; the largest distance any search ever reaches is the longest path. Every path has two ends, and the search from one end finds the other, so nothing is missed — at the price of n full searches.',
    watch: ['a', 'b', 's', 'x', 'y', 'dist', 'queue', 'best'],
    pic: (v, input, line) => draw(v, input, line >= 22 && line <= 25),
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  let a = 0;
  let b = 0;
  for ([a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  let best = 0;
  let dist = [];
  let queue = [];
  let x = 0;
  let y = 0;
  let s = 0;
  for (s = 0; s < n; s++) {
    dist = new Array(n).fill(-1);
    dist[s] = 0;
    queue = [s];
    while (queue.length > 0) {
      x = queue.shift();
      best = Math.max(best, dist[x]);
      for (y of adj[x]) {
        if (dist[y] === -1) {
          dist[y] = dist[x] + 1;
          queue.push(y);
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes one empty neighbour list per node, adj.', 'The searches need to ask "who is next to x?" quickly, which a plain edge list cannot answer.', 'Array.from builds n separate empty arrays; the callback makes a new one for each slot.', 'new Array(n).fill([]) would share one array between every node, a classic bug.', 'The first step of any graph search over an edge list.'),
      N(3, 'Declares a, the first end of the edge being read.', 'Declaring it before the loop lets the picture show the edge being added.', 'A plain let set to 0; the loop overwrites it.', 'Destructuring inside the loop header with const would hide it from the panel.', 'Reading pairs out of an edge list.'),
      N(4, 'Declares b, the second end of the edge being read.', 'It pairs with a so each edge is visible as it is added.', 'A plain let set to 0; the loop overwrites it.', 'Reading edges[i][1] each time works too but is noisier.', 'Reading pairs out of an edge list.'),
      N(5, 'Takes each edge in typed order, splitting it into a and b.', 'Every edge must be known from both of its ends before any search starts.', 'for…of with [a, b] destructures each pair into the two variables.', 'An index loop over edges does the same with edges[i][0] and edges[i][1].', 'Turning an edge list into neighbour lists.'),
      N(6, 'Records b as a neighbour of a.', 'A search standing on a must be able to step to b.', 'push appends b to the end of a\'s list.', 'A Set per node would also refuse duplicates, which a tree never has.', 'Building an undirected adjacency list.'),
      N(7, 'Records a as a neighbour of b.', 'The edge has no direction: a search at b must also reach a.', 'push appends a to the end of b\'s list.', 'Skipping this half would make the graph directed and lose paths.', 'Building an undirected adjacency list.'),
      N(9, 'Starts best, the longest distance seen, at 0.', 'A single node is a path of length 0, so 0 is the floor.', 'A plain number that only grows.', 'Starting at -1 would wrongly report -1 for a one-node tree.', 'A running maximum.'),
      N(10, 'Declares dist, the distances of the current search.', 'Declaring it once outside the loop lets the panel show it the whole time.', 'An empty list for now; each search refills it.', 'A const inside the loop would vanish from the panel between searches.', 'Holding per-node search state.'),
      N(11, 'Declares queue, the nodes waiting to be expanded.', 'Breadth-first search takes nodes in the order they were found.', 'A plain array used front-out, back-in.', 'A stack would give depth-first order, which also works for trees.', 'Holding the frontier of a search.'),
      N(12, 'Declares x, the node being expanded.', 'Kept outside the loops so every step can show it.', 'A plain let; each pass of the search sets it.', 'A const inside the while would be hidden between passes.', 'Tracking the current node of a search.'),
      N(13, 'Declares y, the neighbour being looked at.', 'Kept outside the loops so the picture can show the edge x–y.', 'A plain let; the inner for…of assigns it.', 'for (const y of ...) works the same but hides y from the panel.', 'Tracking the edge under examination.'),
      N(14, 'Declares s, the node the current search starts from.', 'The panel shows which start is being tried.', 'A plain let; the for loop counts it up.', 'Declaring it inside the for header would hide it outside the loop.', 'Looping over every start node.'),
      N(15, 'Tries every node s as the start of a search.', 'Some longest path starts at some node; trying all of them is sure to include it.', 's counts from 0 to n - 1.', 'Trying only leaves (one neighbour) halves the work but keeps O(n²).', 'The outer loop of a try-every-start search.'),
      N(16, 'Marks every node unreached (-1) for this search.', 'Distances from the previous start mean nothing for this one.', 'new Array(n).fill(-1) makes a fresh list of n entries.', 'Reusing the old list without clearing it would skip nodes.', 'Resetting state between searches.'),
      N(17, 'Puts the start s at distance 0.', 'A node is zero edges away from itself.', 'A single assignment into dist.', 'Leaving it -1 would let the search step back into s.', 'Seeding a breadth-first search.'),
      N(18, 'Puts s alone in the queue.', 'The search grows outward from s.', 'A one-element array.', 'Pushing s onto the old queue works too, since the old one is empty.', 'Seeding a breadth-first search.'),
      N(19, 'Keeps expanding while some node waits.', 'When the queue empties, every node reachable from s has a distance.', 'queue.length > 0 is checked before each pass.', 'Counting reached nodes up to n stops at the same moment in a tree.', 'The main loop of a breadth-first search.'),
      N(20, 'Takes the oldest waiting node as x.', 'Oldest first means nodes come out in order of distance.', 'shift removes and returns the first element.', 'Keeping a head index avoids the cost of shift on long queues.', 'Dequeuing in breadth-first search.'),
      N(21, 'Raises best if x is farther from s than any earlier find.', 'x\'s distance is the length of a path s to x, a candidate answer.', 'Math.max keeps the larger number.', 'Checking only after the search ends works too, by scanning dist.', 'Updating a running maximum.'),
      N(22, 'Looks at each neighbour y of x.', 'The unseen neighbours are one edge farther from s than x.', 'for…of walks x\'s list in the order the edges were typed.', 'Walking edges instead of a list would cost a full scan per node.', 'Expanding a node in a graph search.'),
      N(23, 'Checks whether y has not been reached yet.', 'In a tree the only reached neighbour is the one x came from; going back would loop.', 'dist[y] is -1 exactly for unreached nodes.', 'Passing the parent along instead of dist works for trees but not for general graphs.', 'Avoiding revisits in a search.'),
      N(24, 'Gives y the distance of x plus one.', 'The path to y is the path to x plus the edge x–y.', 'dist[x] + 1 stored at index y.', 'Storing the parent instead would let us rebuild the path, not just its length.', 'Recording distances in breadth-first search.'),
      N(25, 'Queues y to be expanded later.', 'y\'s own neighbours still need distances.', 'push adds y to the back of the queue.', 'Recursing into y would make this a depth-first search.', 'Enqueuing in breadth-first search.'),
      N(30, 'Returns the longest distance found over all searches.', 'Every pair of nodes was measured by the search from one of them.', 'best holds the maximum of every dist value seen.', 'Returning the path itself would need parents recorded.', 'The end of a try-every-start search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n searches visits every node and edge once, O(n) per search; the neighbour lists, distances and queue take O(n) memory.' },
  },
  optimal: {
    name: 'Two searches: farthest from anywhere, then farthest from there',
    idea: 'Search from node 0 and take the node p farthest from it: p is always one end of some longest path. A second search from p then reaches the other end, and that distance is the diameter. Two searches instead of n.',
    watch: ['a', 'b', 'x', 'y', 'dist', 'queue', 'end', 'p', 'q'],
    pic: (v, input, line) => draw(v, input, line >= 24 && line <= 27),
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  let a = 0;
  let b = 0;
  for ([a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  let dist = [];
  let queue = [];
  let x = 0;
  let y = 0;
  let end = 0;
  let p = -1;
  let q = -1;
  function farthest(start) {
    dist = new Array(n).fill(-1);
    dist[start] = 0;
    queue = [start];
    end = start;
    while (queue.length > 0) {
      x = queue.shift();
      if (dist[x] > dist[end]) end = x;
      for (y of adj[x]) {
        if (dist[y] === -1) {
          dist[y] = dist[x] + 1;
          queue.push(y);
        }
      }
    }
    return end;
  }
  p = farthest(0);
  q = farthest(p);
  return dist[q];
}`,
    notes: [
      header,
      N(2, 'Makes one empty neighbour list per node, adj.', 'The searches need to ask "who is next to x?" quickly, which a plain edge list cannot answer.', 'Array.from builds n separate empty arrays; the callback makes a new one for each slot.', 'new Array(n).fill([]) would share one array between every node, a classic bug.', 'The first step of any graph search over an edge list.'),
      N(3, 'Declares a, the first end of the edge being read.', 'Declaring it before the loop lets the picture show the edge being added.', 'A plain let set to 0; the loop overwrites it.', 'Destructuring inside the loop header with const would hide it from the panel.', 'Reading pairs out of an edge list.'),
      N(4, 'Declares b, the second end of the edge being read.', 'It pairs with a so each edge is visible as it is added.', 'A plain let set to 0; the loop overwrites it.', 'Reading edges[i][1] each time works too but is noisier.', 'Reading pairs out of an edge list.'),
      N(5, 'Takes each edge in typed order, splitting it into a and b.', 'Every edge must be known from both of its ends before any search starts.', 'for…of with [a, b] destructures each pair into the two variables.', 'An index loop over edges does the same with edges[i][0] and edges[i][1].', 'Turning an edge list into neighbour lists.'),
      N(6, 'Records b as a neighbour of a.', 'A search standing on a must be able to step to b.', 'push appends b to the end of a\'s list.', 'A Set per node would also refuse duplicates, which a tree never has.', 'Building an undirected adjacency list.'),
      N(7, 'Records a as a neighbour of b.', 'The edge has no direction: a search at b must also reach a.', 'push appends a to the end of b\'s list.', 'Skipping this half would make the graph directed and lose paths.', 'Building an undirected adjacency list.'),
      N(9, 'Declares dist, the distances of the current search.', 'Both searches share it, and the answer is read from it at the end.', 'An empty list for now; farthest refills it.', 'Returning dist from farthest would also work, with more values passed around.', 'Holding per-node search state.'),
      N(10, 'Declares queue, the nodes waiting to be expanded.', 'Breadth-first search takes nodes in the order they were found.', 'A plain array used front-out, back-in.', 'A stack (depth-first) finds the same farthest distance in a tree.', 'Holding the frontier of a search.'),
      N(11, 'Declares x, the node being expanded.', 'Kept outside the function so the panel always shows it.', 'A plain let; each pass of the search sets it.', 'A const inside the loop would hide it between passes.', 'Tracking the current node of a search.'),
      N(12, 'Declares y, the neighbour being looked at.', 'Kept outside so the picture can show the edge x–y.', 'A plain let; the inner for…of assigns it.', 'for (const y of ...) hides y from the panel.', 'Tracking the edge under examination.'),
      N(13, 'Declares end, the farthest node found so far in a search.', 'Each search must report which node is farthest, not only how far.', 'A plain let; farthest resets it to its start.', 'Taking the last node out of the queue gives the same node in breadth-first order.', 'Remembering the argmax of a search.'),
      N(14, 'Declares p, the first search\'s farthest node.', 'p is one end of a longest path.', 'Starts at -1 meaning "not found yet".', 'A const declared at its use would be unreadable to the panel before then.', 'Holding an intermediate result.'),
      N(15, 'Declares q, the second search\'s farthest node.', 'q is the other end of that longest path.', 'Starts at -1 meaning "not found yet".', 'Not storing q and returning Math.max(...dist) gives the same number.', 'Holding an intermediate result.'),
      N(16, 'Declares farthest, a search that returns the node farthest from start.', 'The same search runs twice, so it is written once.', 'An inner function; it reads n and adj and writes dist, queue and end.', 'Copying the loop twice would work but doubles the code to read.', 'Reusing a search with different starts.'),
      N(17, 'Marks every node unreached (-1).', 'The second search must not see the first search\'s distances.', 'new Array(n).fill(-1) makes a fresh list.', 'Clearing the old list in a loop works too.', 'Resetting state between searches.'),
      N(18, 'Puts start at distance 0.', 'A node is zero edges from itself.', 'A single assignment into dist.', 'Leaving it -1 would let the search walk back into start.', 'Seeding a breadth-first search.'),
      N(19, 'Puts start alone in the queue.', 'The search grows outward from start.', 'A one-element array.', 'Any container works as long as it is taken oldest-first.', 'Seeding a breadth-first search.'),
      N(20, 'Makes start the farthest node so far.', 'If the tree is one node, start is also the answer.', 'end = start, distance 0.', 'Starting end at -1 would need a guard on dist[end].', 'Initialising an argmax.'),
      N(21, 'Keeps expanding while some node waits.', 'When the queue empties every node has its distance from start.', 'queue.length > 0 is checked before each pass.', 'Counting reached nodes up to n stops at the same time in a tree.', 'The main loop of a breadth-first search.'),
      N(22, 'Takes the oldest waiting node as x.', 'Oldest first means nodes come out in order of distance.', 'shift removes and returns the first element.', 'A head index avoids shift\'s cost on long queues.', 'Dequeuing in breadth-first search.'),
      N(23, 'Moves end to x if x is strictly farther than end.', 'The search must report its farthest node.', 'Compares the two stored distances; ties keep the earlier node.', 'Any farthest node works; keeping the first makes the run repeatable.', 'Updating a running argmax.'),
      N(24, 'Looks at each neighbour y of x.', 'Unseen neighbours are one edge farther from start.', 'for…of walks x\'s list in typed edge order.', 'Scanning the whole edge list per node would cost O(n²).', 'Expanding a node in a graph search.'),
      N(25, 'Checks whether y is still unreached.', 'The only reached neighbour in a tree is the one x came from.', 'dist[y] is -1 exactly for unreached nodes.', 'Passing the parent along works in a tree but not in a general graph.', 'Avoiding revisits in a search.'),
      N(26, 'Gives y the distance of x plus one.', 'The path to y is the path to x plus the edge x–y.', 'dist[x] + 1 stored at index y.', 'Storing parents as well would let us print the path.', 'Recording distances in breadth-first search.'),
      N(27, 'Queues y for later expansion.', 'y\'s own neighbours still need distances.', 'push adds y to the back.', 'Recursing into y would make the search depth-first.', 'Enqueuing in breadth-first search.'),
      N(31, 'Returns the farthest node found.', 'The caller needs the node, not the distance; dist keeps the distance.', 'end holds the first node at the largest distance.', 'Returning [end, dist[end]] would avoid reading dist afterwards.', 'Returning an argmax from a helper.'),
      N(33, 'Searches from node 0 and keeps its farthest node as p.', 'From any start, the farthest node is an end of some longest path.', 'Calls farthest(0) and stores the result.', 'Any start node works; 0 always exists.', 'The first sweep of the two-sweep diameter trick.'),
      N(34, 'Searches again from p and keeps its farthest node as q.', 'From an end of a longest path, the farthest node is the other end.', 'Calls farthest(p); dist now holds distances from p.', 'Searching from every node instead is the O(n²) brute force.', 'The second sweep of the two-sweep diameter trick.'),
      N(35, 'Returns the distance from p to q, the diameter.', 'p and q are the two ends of a longest path.', 'dist still holds the second search\'s distances.', 'Math.max(...dist) gives the same number.', 'Reading the answer off the last search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two breadth-first searches, each visiting every node and edge once; the lists, distances and queue take O(n) memory.' },
  },
  teaching: {
    statement: 'A tree with n nodes, numbered 0 to n - 1, is given as its n - 1 undirected edges. The length of a path is the number of edges on it. Return the length of the longest path between any two nodes (the tree\'s diameter). The path may start and end anywhere; it does not have to pass through node 0. This is the general-tree version: the binary-tree "Diameter of Binary Tree" on the sheet gives a root with left and right children instead of an edge list.',
    inputFormat: 'edges: the tree\'s edges as pairs like 0-1, 1-2. With k edges the nodes are 0 to k; the edges must join them into one tree. Empty means one node.',
    outputFormat: 'One whole number: the number of edges on the longest path (0 for a single node).',
    intuition: 'Stand anywhere and walk to the farthest node p. No path can stick out farther past p, so p is one end of a longest path. From p, the farthest node is the other end, and that distance is the diameter.',
    bruteForce: 'Run a breadth-first search from every node and keep the largest distance any search reaches: n searches of O(n) each, O(n²) time and O(n) memory.',
    optimal: 'Two breadth-first searches: from node 0 to its farthest node p, then from p to its farthest node; that second distance is the answer. O(n) time and memory. A single depth-first pass that combines each node\'s two deepest branches is the other standard O(n) answer.',
    edgeCases: ['No edges: a single node, diameter 0.', 'A straight line (path graph): the diameter is the number of edges.', 'A star (one centre joined to all others): the diameter is 2 whenever there are at least two edges.', 'The longest path does not pass through node 0, so measuring only from node 0 is wrong.'],
    mistakes: ['Counting nodes instead of edges (off by one).', 'Returning the farthest distance from node 0 without the second search.', 'Forgetting to add each edge in both directions, which hides half the paths.', 'Not resetting the distances between the two searches.'],
    hints: ['If you walk from any node to the node farthest from it, where do you end up relative to the longest path?', 'Once you know one end of a longest path, how do you find its length?'],
    interview: 'Say the O(n²) "search from everyone" first, then the two-search trick and why the first farthest node is an end of a diameter (an exchange argument). Mention the one-pass depth-first alternative that combines the two deepest branches at every node; it also gives the answer for weighted edges with non-negative weights.',
  },
  examples: [
    { name: 'Longest path avoids node 0', raw: { edges: '0-1, 1-2, 1-3, 3-4, 4-5, 2-6' }, why: 'The longest path 6-2-1-3-4-5 has 5 edges; node 0 hangs off the side and is not on it.' },
    { name: 'Single node', raw: { edges: '' }, why: 'No edges at all: the only path has length 0, and the edge loop never runs.' },
    { name: 'Star', raw: { edges: '3-0, 3-1, 3-2, 3-4' }, why: 'Every leaf is two edges from every other leaf, so the diameter is 2 and many paths tie.' },
    { name: 'Straight line typed out of order', raw: { edges: '2-3, 0-4, 4-2, 1-3' }, why: 'The path 0-4-2-3-1 is the whole tree, so the diameter is all 4 edges.' },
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
    const chain = rand() < 0.25;
    for (let i = 1; i < n; i++) {
      const parent = chain ? i - 1 : randInt(rand, 0, i - 1);
      const u = label[i] as number;
      const w = label[parent] as number;
      edges.push(rand() < 0.5 ? [u, w] : [w, u]);
    }
    for (let i = edges.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = edges[i] as Edge;
      edges[i] = edges[j] as Edge;
      edges[j] = t;
    }
    return { edges: edgeText(edges) };
  },
});
