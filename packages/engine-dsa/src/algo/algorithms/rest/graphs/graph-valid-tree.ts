import type { Viz } from '../../../types.js';
import { type Edge, type GraphIn, adjacency, edgeText, graphInput, graphViz, randomGraph, trueAt } from '../../graph/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const io = graphInput({ maxN: 8, maxEdges: 10, directed: false });

const header = solveNote(
  'returns true when the n nodes and the edges form one tree (connected, no cycle), false otherwise',
  'n (the node count) and edges (the [u, v] pairs)',
  'A plain function is enough; the graph is built inside it from the edge list.',
  'Checking that a network of cables or a family chart has no loops and no separate pieces.',
);

const flags = (v: unknown): boolean[] => (Array.isArray(v) ? v.map((x) => x === true) : []);
const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: GraphIn): Viz {
  if (Array.isArray(v['parent'])) {
    const parent = list(v['parent']);
    const u = at(v['u']);
    const w = at(v['v']);
    const hl = [at(v['ru']), at(v['rv'])].filter((x): x is number => x !== null);
    return {
      kind: 'dsu',
      parent,
      size: Array.isArray(v['size']) ? list(v['size']) : parent.map(() => 1),
      highlight: hl,
      edge: u !== null && w !== null ? ([u, w] as const) : null,
      components: parent.filter((p, i) => p === i).length,
      answers: [],
    };
  }
  const u = at(v['u']);
  const w = at(v['v']);
  return graphViz(input.n, input.edges, {
    current: at(v['x']),
    settled: trueAt(flags(v['seen'])),
    frontier: list(v['queue']),
    frontierLabel: 'Queue',
    edge: u !== null && w !== null ? [u, w] : null,
  });
}

export const graphValidTree = problem<GraphIn, boolean>({
  id: 'graph-valid-tree',
  title: 'Graph Valid Tree',
  source: restCredit(90, 'Graph Valid Tree', [
    tufPage('graph-valid-tree', 'Graph Valid Tree'),
    doocs(261, 'Graph Valid Tree'),
    leetcode('graph-valid-tree', 261, 'Graph Valid Tree'),
  ]),
  family: 'graph',
  catalogueIds: ['t0090'],
  fields: io.fields,
  limits: '1–8 nodes, 0–10 undirected edges, no self-loops or repeated edges. (The original allows up to 2000 nodes and 5000 edges; this size keeps every step visible.)',
  parse: io.parse,
  oracle({ n, edges }) {
    if (edges.length !== n - 1) return false;
    const adj = adjacency(n, edges);
    const mark = new Set<number>([0]);
    const todo = [0];
    while (todo.length > 0) {
      const x = todo.pop() as number;
      for (const y of adj[x] ?? []) {
        if (!mark.has(y)) {
          mark.add(y);
          todo.push(y);
        }
      }
    }
    return mark.size === n;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic,
  brute: {
    name: 'Search before every edge, then check reach',
    idea: 'Add the edges one at a time. Before adding u-v, search from u over the edges already added: if v is already reachable, this edge closes a cycle. After all edges, search once from node 0 and check that every node was reached.',
    watch: ['adj', 'u', 'v', 'seen', 'queue', 'x', 'y', 'count'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  let seen = [];
  let queue = [];
  let x = -1;
  for (const [u, v] of edges) {
    seen = new Array(n).fill(false);
    queue = [u];
    seen[u] = true;
    while (queue.length > 0) {
      x = queue.shift();
      for (const y of adj[x]) {
        if (!seen[y]) {
          seen[y] = true;
          queue.push(y);
        }
      }
    }
    if (seen[v]) {
      return false;
    }
    adj[u].push(v);
    adj[v].push(u);
  }
  seen = new Array(n).fill(false);
  queue = [0];
  seen[0] = true;
  let count = 1;
  while (queue.length > 0) {
    x = queue.shift();
    for (const y of adj[x]) {
      if (!seen[y]) {
        seen[y] = true;
        count++;
        queue.push(y);
      }
    }
  }
  return count === n;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'The graph is built up edge by edge, so it starts with no edges at all.', 'Array.from with a function gives n separate empty arrays.', 'fill([]) would put one shared array in every slot, a classic bug.', 'Growing a graph incrementally while checking each addition.'),
      N(3, 'Declares seen, the "already reached" flags of the current search.', 'Each search needs to know which nodes it has visited so it never loops forever.', 'Declared once here and replaced by a fresh array for every search.', 'A Set of visited nodes works too; an array indexed by node is simpler.', 'Any graph search: the visited marks.'),
      N(4, 'Declares queue, the nodes found but not yet expanded.', 'Breadth-first search expands nodes in the order they were found.', 'A plain array used first-in, first-out with push and shift.', 'A stack (push and pop) would make it depth-first; either finds the same set.', 'Breadth-first search over any graph.'),
      N(5, 'Declares x, the node being expanded.', 'Declaring it before the loops lets the picture show it at every step.', 'Starts at -1, meaning "no node yet".', 'A const inside the loop would be out of view between searches.', 'Keeping a loop variable visible for tracing.'),
      N(6, 'Takes the next edge u-v in the order typed.', 'Each edge is tested before it is added to the graph.', 'Destructuring names the two endpoints u and v.', 'Testing all edges at the end instead would not tell which edge closed the loop.', 'Validating items one by one as they arrive.'),
      N(7, 'Clears the visited flags for a new search.', 'Each edge gets its own search over the graph built so far.', 'A fresh array of n false values.', 'Reusing old flags would wrongly treat earlier visits as current.', 'Restarting a search from scratch for each query.'),
      N(8, 'Starts the queue with u alone.', 'The search asks: what can u already reach without this edge?', 'An array holding just u.', 'Searching from v instead gives the same answer, since paths go both ways.', 'Seeding a breadth-first search.'),
      N(9, 'Marks u as reached.', 'Marking on entry stops u from being queued again by a neighbour.', 'Sets seen[u] to true.', 'Marking when dequeued instead can queue a node twice.', 'The first step of every BFS.'),
      N(10, 'Keeps searching while any found node is still unexpanded.', 'When the queue is empty, everything reachable from u has been reached.', 'Checks that the queue still holds something.', 'A recursive depth-first search would replace this loop with calls.', 'The main loop of breadth-first search.'),
      N(11, 'Takes the oldest found node out of the queue.', 'Its neighbours are about to be looked at.', 'shift removes and returns the first entry.', 'shift is O(length); a head index is faster for big queues.', 'Dequeuing in breadth-first order.'),
      N(12, 'Looks at each neighbour y of x in the graph built so far.', 'A neighbour not yet reached joins the search.', 'for…of over the list adj[x].', 'An adjacency matrix would make this loop cost n each time.', 'Expanding a node in any graph search.'),
      N(13, 'Checks whether y is new to this search.', 'Only unreached nodes are queued, so each is processed once.', 'Reads the flag seen[y] and negates it.', 'Skipping this test makes the search loop around any cycle.', 'The visited check of every search.'),
      N(14, 'Marks y as reached.', 'It is now known to be connected to u.', 'Sets seen[y] to true.', 'Recording the parent too would let us print the path.', 'Marking a node in breadth-first search.'),
      N(15, 'Adds y to the back of the queue.', 'Its own neighbours will be looked at later.', 'push appends to the end of the array.', 'unshift would put it at the front and turn this into depth-first order.', 'Enqueuing in breadth-first search.'),
      N(19, 'Checks whether v was reached from u without the new edge.', 'If it was, there is already a path u…v, and the edge would close a cycle.', 'Reads seen[v] after the search is over.', 'Stopping the search early as soon as v is reached saves a little work.', 'Detecting a cycle before adding an edge.'),
      N(20, 'Returns false: the graph has a cycle.', 'A tree has exactly one path between any two nodes, never two.', 'Leaves at once; the remaining edges do not matter.', 'Counting all bad edges would answer a different question.', 'Failing fast on the first broken rule.'),
      N(22, 'Adds v to the neighbours of u.', 'The edge is safe, so it joins the graph used by the next searches.', 'push appends to adj[u].', 'Adding before the search would make every edge look like a cycle.', 'Growing a graph after a check passes.'),
      N(23, 'Adds u to the neighbours of v.', 'The graph is undirected, so the edge works both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Storing any two-way relation.'),
      N(25, 'Clears the flags for the final connectivity search.', 'No cycle was found; now the graph must also be in one piece.', 'A fresh array of n false values.', 'Counting components with union-find would answer this too.', 'Checking that a graph is connected.'),
      N(26, 'Starts the final search from node 0.', 'If the graph is connected, node 0 reaches every node.', 'Any start node would do; node 0 always exists because n ≥ 1.', 'Starting from the node with most edges changes nothing.', 'Seeding a connectivity check.'),
      N(27, 'Marks node 0 as reached.', 'Stops node 0 from being queued again.', 'Sets seen[0] to true.', 'Same rule as the searches above.', 'The first step of every BFS.'),
      N(28, 'Counts node 0 as reached: count = 1.', 'The answer compares this count with n at the end.', 'A counter that grows each time a new node is marked.', 'Counting the true flags at the end would also work.', 'Measuring how much of a graph one search covers.'),
      N(29, 'Keeps searching while nodes wait in the queue.', 'An empty queue means every node connected to 0 was reached.', 'Checks that the queue still holds something.', 'A depth-first search would reach the same nodes.', 'The main loop of breadth-first search.'),
      N(30, 'Takes the oldest waiting node out of the queue.', 'Its neighbours are looked at next.', 'shift removes and returns the first entry.', 'pop would take the newest instead, giving depth-first order.', 'Dequeuing in breadth-first order.'),
      N(31, 'Looks at each neighbour y of x in the finished graph.', 'Every edge is now present, so this search sees the whole graph.', 'for…of over adj[x].', 'Reading the edge list each time would cost m per node.', 'Expanding a node in breadth-first search.'),
      N(32, 'Checks whether y has not been reached yet.', 'A reached node must not be counted twice.', 'Reads seen[y] and negates it.', 'Without it, a cycle would loop forever (none is left here, but the rule stays).', 'The visited check of every search.'),
      N(33, 'Marks y as reached.', 'It is connected to node 0.', 'Sets seen[y] to true.', 'Same marking rule as before.', 'Marking a node in breadth-first search.'),
      N(34, 'Adds one to the reached count.', 'Each newly reached node is counted exactly once.', 'count++ increases it by one.', 'Counting at dequeue time would give the same total.', 'Counting the size of a connected piece.'),
      N(35, 'Queues y so its neighbours get looked at.', 'Nodes behind y may only be reachable through it.', 'push appends to the end.', 'A recursive call on y would do the same depth-first.', 'Enqueuing in breadth-first search.'),
      N(39, 'Returns whether the search reached all n nodes.', 'No cycle plus connected is exactly the definition of a tree.', 'Compares count with n.', 'Also checking edges.length === n − 1 would be redundant here.', 'The final verdict of a tree check.'),
    ],
    complexity: { time: 'O(m × (n + m))', space: 'O(n + m)', reason: 'Each of the m edges triggers a search over the graph built so far, costing up to O(n + m); the final search adds O(n + m). The lists and flags take O(n + m) memory.' },
  },
  optimal: {
    name: 'Count the edges, then union-find',
    idea: 'A tree on n nodes has exactly n − 1 edges, so any other count fails at once. With n − 1 edges, the graph is a tree exactly when no edge joins two nodes already in the same group; union-find answers "same group?" in near-constant time.',
    watch: ['parent', 'size', 'u', 'v', 'ru', 'rv'],
    listing: `function solve({ n, edges }) {
  if (edges.length !== n - 1) {
    return false;
  }
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  let ru = -1;
  let rv = -1;
  for (const [u, v] of edges) {
    ru = u;
    while (parent[ru] !== ru) {
      ru = parent[ru];
    }
    rv = v;
    while (parent[rv] !== rv) {
      rv = parent[rv];
    }
    if (ru === rv) {
      return false;
    }
    if (size[ru] < size[rv]) {
      [ru, rv] = [rv, ru];
    }
    parent[rv] = ru;
    size[ru] += size[rv];
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Checks that there are exactly n − 1 edges.', 'Every tree on n nodes has n − 1 edges; fewer leaves pieces apart, more forces a cycle.', 'Compares the edge count with n − 1.', 'Skipping this test needs a separate connectivity check at the end.', 'A cheap counting test before any real work.'),
      N(3, 'Returns false: the edge count alone rules out a tree.', 'No arrangement of the wrong number of edges can be a tree.', 'Leaves before building anything.', 'Running the full check anyway would reach the same answer more slowly.', 'Failing fast on an impossible size.'),
      N(5, 'Makes every node its own group: parent[i] = i.', 'Before any edge, each node stands alone and is the root of its group.', 'Array.from with (_, i) => i fills 0, 1, …, n − 1.', 'A map of node to group label works but merging labels costs O(n).', 'Setting up union-find.'),
      N(6, 'Sets every group size to 1.', 'Sizes let the smaller group hang under the larger, keeping paths short.', 'fill(1) because each group starts with one node.', 'Union by rank (tree height) works equally well.', 'Union by size in union-find.'),
      N(7, 'Declares ru, the root of u\'s group.', 'Declared before the loop so the picture can show it on every step.', 'Starts at -1, meaning "not found yet".', 'A const inside the loop would vanish between edges.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares rv, the root of v\'s group.', 'Two roots are compared to decide whether the edge closes a cycle.', 'Starts at -1, meaning "not found yet".', 'Same reason as ru above.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Takes the next edge u-v.', 'Each edge either merges two groups or proves a cycle.', 'Destructuring names the endpoints u and v.', 'The order does not change the verdict, only which edge is blamed.', 'Processing connections one by one.'),
      N(10, 'Starts the climb from u.', 'The root of u\'s group is found by following parent links upward.', 'ru begins at u itself.', 'A recursive find function is the usual packaged form.', 'The find step of union-find.'),
      N(11, 'Keeps climbing while ru is not a root.', 'Only a root points to itself; that node names the whole group.', 'Compares parent[ru] with ru.', 'Path compression would also re-point nodes to the root on the way.', 'The find loop of union-find.'),
      N(12, 'Moves ru one step up to its parent.', 'Each step gets closer to the root.', 'Assigns parent[ru] to ru.', 'Union by size keeps this climb to about log n steps.', 'Walking up a parent-pointer tree.'),
      N(14, 'Starts the climb from v.', 'The root of v\'s group is found the same way.', 'rv begins at v itself.', 'A shared helper function would avoid writing the climb twice.', 'The find step of union-find.'),
      N(15, 'Keeps climbing while rv is not a root.', 'Stops at the node that points to itself.', 'Compares parent[rv] with rv.', 'Same loop as for u.', 'The find loop of union-find.'),
      N(16, 'Moves rv one step up to its parent.', 'Each step gets closer to v\'s root.', 'Assigns parent[rv] to rv.', 'Same as the climb for u.', 'Walking up a parent-pointer tree.'),
      N(18, 'Checks whether u and v already share a root.', 'Same root means they are already connected, so this edge would make a cycle.', 'Compares the two roots.', 'Comparing u and v directly would miss indirect connections.', 'Cycle detection with union-find.'),
      N(19, 'Returns false: this edge closes a cycle.', 'A tree never has two different paths between the same pair of nodes.', 'Leaves at once; later edges are never read.', 'Collecting every such edge would answer "which edges are extra".', 'Failing fast on a broken rule.'),
      N(21, 'Checks whether u\'s group is the smaller one.', 'The smaller group should hang under the larger to keep trees shallow.', 'Compares the two sizes.', 'Always attaching rv under ru works but can build long chains.', 'Union by size in any union-find.'),
      N(22, 'Swaps ru and rv so ru names the larger group.', 'The next line always hangs rv under ru.', 'Destructuring assignment swaps two variables in one statement.', 'A temporary variable swap takes three lines.', 'Normalising the order of two values.'),
      N(24, 'Hangs the smaller group\'s root under the larger one\'s.', 'The two groups become one, joined by this edge.', 'Sets parent[rv] to ru.', 'Changing every member\'s label would cost O(n) per merge.', 'The union step of union-find.'),
      N(25, 'Adds the smaller group\'s size to the larger.', 'ru now leads every node of both groups.', 'size[ru] grows by size[rv].', 'Union by rank would bump the rank only on ties.', 'Keeping group sizes correct after a merge.'),
      N(27, 'Returns true: n − 1 edges and no cycle.', 'With exactly n − 1 edges and no cycle, the graph must be connected, so it is a tree.', 'Reached only when every edge merged two different groups.', 'A final count of roots equal to 1 would double-check it.', 'Concluding a union-find validation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'At most n − 1 edges are processed; union by size keeps every climb to O(log n) steps. Only the parent and size arrays of n entries are stored.' },
  },
  teaching: {
    statement: 'You are given n nodes numbered 0 to n − 1 and a list of undirected edges. Decide whether these edges make the nodes into a single tree: every node reachable from every other, and no cycle anywhere.',
    inputFormat: 'n: the number of nodes (1 to 8 here). edges: pairs like 0-1, 2-3, each joining two different nodes, no pair repeated.',
    outputFormat: 'true when the graph is one tree, false when it has a cycle or is split into pieces.',
    intuition: 'A tree is the most economical way to connect n nodes: exactly n − 1 edges, no spare. Fewer edges cannot connect everything; more must create a loop. With exactly n − 1 edges, one loop would leave too few edges for the rest, so "no cycle" is all that is left to check.',
    bruteForce: 'Before adding each edge, search the graph so far to see if its ends are already connected (cycle → false); then search once more to check everything is reached: O(m × (n + m)).',
    optimal: 'Reject unless there are n − 1 edges; then union the endpoints of each edge, failing if both are already in one group: O(n log n) with union by size.',
    edgeCases: ['n = 1 with no edges → true: a single node is a tree.', 'No edges but n > 1 → false: the nodes are in separate pieces.', 'Exactly n − 1 edges with a cycle → false, because some node is then left out.', 'More than n − 1 edges → false without looking further.'],
    mistakes: ['Checking only "no cycle" and forgetting connectivity (a forest is not a tree).', 'Checking only the edge count: n − 1 edges can still hold a cycle plus a lonely node.', 'Treating edges as directed, so u-v and v-u look unrelated.'],
    hints: ['How many edges does any tree on n nodes have?', 'If the count is right, which one extra property is enough to be sure it is a tree?', 'Which structure tells you quickly whether two nodes are already connected?'],
    interview: 'State the definition (connected and acyclic) and the n − 1 edge fact. Offer the BFS/DFS check (count reached nodes, watch for a non-parent visited neighbour) and the union-find version; both are O(n + m) or close to it.',
  },
  examples: [
    { name: 'A six-node tree', raw: { n: '6', edges: '0-3, 3-5, 1-3, 2-5, 4-2' }, why: 'Five edges join six nodes with no loop; union-find swaps roots and climbs more than one step.' },
    { name: 'Right count, but a loop', raw: { n: '5', edges: '0-1, 1-2, 2-0, 3-4' }, why: 'There are n − 1 = 4 edges, yet 0-1-2 is a triangle and nodes 3, 4 are cut off; the cycle is caught at edge 2-0.' },
    { name: 'Too few edges', raw: { n: '4', edges: '0-1, 2-3' }, why: 'Two separate pieces: the count check fails at once, and the brute force finds only 2 of 4 nodes reachable.' },
    { name: 'A single node', raw: { n: '1', edges: '' }, why: 'The smallest case: one node and no edges is already a tree.' },
    { name: 'Too many edges', raw: { n: '3', edges: '0-1, 1-2, 2-0' }, why: 'Three edges on three nodes must contain a cycle.' },
  ],
  generate(rand) {
    if (rand() < 0.45) {
      const n = randInt(rand, 1, 8);
      const edges: Edge[] = [];
      for (let i = 1; i < n; i++) edges.push(rand() < 0.5 ? [i, randInt(rand, 0, i - 1)] : [randInt(rand, 0, i - 1), i]);
      for (let i = edges.length - 1; i > 0; i--) {
        const j = randInt(rand, 0, i);
        const t = edges[i] as Edge;
        edges[i] = edges[j] as Edge;
        edges[j] = t;
      }
      if (n > 2 && rand() < 0.3) edges.pop();
      return { n: S(n), edges: edgeText(edges) };
    }
    return randomGraph(rand, { maxN: 8, maxEdges: 10 });
  },
});
