import { bitGrid, err, intValue } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import { ADJ_LINES, adjNotes, adjacency, cellViz, credit, gridOf, gridText, randomGrid, graphInput, graphViz, N, randInt, randomGraph, traceAdj, trueAt, type Edge, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's first graph problems (positions 379–384): traversals, connected
 * components, provinces and the grid flood problems.
 */

const S = String;
const list = (xs: ReadonlyArray<number>) => (xs.length === 0 ? 'nothing' : xs.join(', '));

// ───────────────────────────── 379 Traversal Techniques ─────────────────────────────

interface Orders {
  bfs: number[];
  dfs: number[];
}

const travInput = graphInput({ maxN: 8, maxEdges: 12, directed: false });

/**
 * The BFS-then-DFS part shared by both approaches. `base` is the listing line of
 * `const seen = new Array(n).fill(false);`; `nb(u)` returns u's neighbours in edge order (the
 * brute version traces its own edge scan inside it).
 */
function traceOrders(t: Tracer, n: number, edges: ReadonlyArray<Edge>, base: number, nb: (u: number, pic: () => ReturnType<typeof graphViz>) => number[]): Orders {
  const seen = new Array<boolean>(n).fill(false);
  const bfs: number[] = [];
  let queue: number[] = [];
  const tree: Edge[] = [];
  const pos: Array<number | null> = new Array<number | null>(n).fill(null);
  let cur: number | null = null;
  let edge: Edge | null = null;
  let flags = seen;
  let waiting: number[] = queue;
  let label = 'Queue (front first)';
  const pic = () => graphViz(n, edges, { current: cur, settled: trueAt(flags), frontier: waiting, frontierLabel: label, dist: pos, edge, treeEdges: tree });
  t.emit('init', base, `No node is seen yet: ${S(n)} false flag(s).`, pic(), [['seen', seen.map((f) => (f ? 'T' : 'F')).join('')]]);
  t.emit('init', base + 1, 'The BFS order starts empty.', pic(), [['bfs', '[]']]);
  queue = [0];
  waiting = queue;
  t.emit('queue', base + 2, 'Put the start node 0 in the queue.', pic(), [['queue', '[0]']]);
  seen[0] = true;
  t.emit('mark', base + 3, 'Mark node 0 seen now, so nothing queues it again.', pic(), [['seen[0]', true]]);
  for (;;) {
    t.emit('loop', base + 4, queue.length > 0 ? `${S(queue.length)} node(s) wait in the queue: ${list(queue)}.` : 'The queue is empty: every node reachable from 0 has been visited.', pic(), [['queue', `[${queue.join(',')}]`]]);
    if (queue.length === 0) break;
    const u = queue.shift() ?? 0;
    cur = u;
    edge = null;
    t.emit('dequeue', base + 5, `Take node ${S(u)} from the front of the queue.`, pic(), [['u', u]]);
    bfs.push(u);
    pos[u] = bfs.length;
    t.emit('visit', base + 6, `Node ${S(u)} is number ${S(bfs.length)} in the BFS order.`, pic(), [['bfs', `[${bfs.join(',')}]`]]);
    const ns = nb(u, pic);
    for (const v of ns) {
      edge = [u, v];
      t.emit('neighbour', base + 7, `Neighbour ${S(v)} of node ${S(u)}.`, pic(), [['v', v]]);
      const fresh = seen[v] !== true;
      t.emit('check', base + 8, fresh ? `Node ${S(v)} has not been seen: it joins the queue.` : `Node ${S(v)} was already seen; skip it so it is not queued twice.`, pic(), [['seen[v]', !fresh]]);
      if (fresh) {
        seen[v] = true;
        tree.push([u, v]);
        t.emit('mark', base + 9, `Mark node ${S(v)} seen at the moment it is found.`, pic(), [['seen[v]', true]]);
        queue.push(v);
        t.emit('enqueue', base + 10, `Node ${S(v)} goes to the back of the queue.`, pic(), [['queue', `[${queue.join(',')}]`]]);
      }
    }
  }
  // Depth-first part.
  const dfs: number[] = [];
  const done = new Array<boolean>(n).fill(false);
  const stack: number[] = [];
  tree.length = 0;
  pos.fill(null);
  cur = null;
  edge = null;
  flags = done;
  waiting = stack;
  label = 'Call stack (outermost first)';
  t.emit('init', base + 14, 'The DFS order starts empty.', pic(), [['dfs', '[]']]);
  t.emit('init', base + 15, 'A fresh set of flags for the depth-first walk: nothing is done yet.', pic(), [['done', done.map((f) => (f ? 'T' : 'F')).join('')]]);
  t.emit('define', base + 16, 'Define visit(u): mark u, record it, then dive into each unvisited neighbour.', pic(), []);
  const visit = (u: number) => {
    stack.push(u);
    cur = u;
    done[u] = true;
    t.emit('mark', base + 17, `visit(${S(u)}): mark node ${S(u)} done.`, pic(), [['u', u]]);
    dfs.push(u);
    pos[u] = dfs.length;
    t.emit('visit', base + 18, `Node ${S(u)} is number ${S(dfs.length)} in the DFS order.`, pic(), [['dfs', `[${dfs.join(',')}]`]]);
    const ns = nb(u, pic);
    for (const v of ns) {
      cur = u;
      edge = [u, v];
      t.emit('neighbour', base + 19, `Back in visit(${S(u)}): neighbour ${S(v)}.`, pic(), [['u', u], ['v', v]]);
      const fresh = done[v] !== true;
      t.emit('check', base + 20, fresh ? `Node ${S(v)} is not done: go deeper with visit(${S(v)}) before the next neighbour of ${S(u)}.` : `Node ${S(v)} is already done; do not visit it again.`, pic(), [['done[v]', !fresh]]);
      if (fresh) {
        tree.push([u, v]);
        visit(v);
      }
    }
    stack.pop();
    cur = stack[stack.length - 1] ?? null;
  };
  t.emit('call', base + 23, 'Start the depth-first walk with visit(0).', pic(), []);
  visit(0);
  edge = null;
  t.emit('return', base + 24, `BFS order ${list(bfs)}; DFS order ${list(dfs)}.`, pic(), [['bfs', `[${bfs.join(',')}]`], ['dfs', `[${dfs.join(',')}]`]]);
  return { bfs, dfs };
}

const travFn = N(1, 'Declares solve, which returns the BFS order and the DFS order from node 0.', 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (the node count) and edges (the [u, v] pairs in typed order).', 'Returning both orders in one object lets the two walks be compared on the same graph.', 'Any graph routine that takes a node count and an edge list.');

function orderNotes(base: number, nbExpr: string): LineNote[] {
  return [
    N(base, 'Makes one "seen" flag per node, all false.', 'BFS must never queue a node twice, so it remembers which nodes it has met.', 'new Array(n).fill(false) gives n false flags indexed by node number.', 'A Set of seen nodes works too; an array is simpler when nodes are 0 to n − 1.', 'Every graph search: a visited marker stops cycles from looping forever.'),
    N(base + 1, 'Starts the BFS order empty.', 'Nodes are appended in the order they leave the queue.', 'An array literal that grows as nodes are visited.', 'Printing as you go works too, but a list can be returned and compared.', 'Recording the order a search visits things, e.g. for a crawler log.'),
    N(base + 2, 'Puts the start node 0 in the queue.', 'Breadth-first search spreads out from one start node.', 'An array used as a queue: push at the back, shift from the front.', 'A head index into the array avoids shift\'s cost on big graphs; at 8 nodes it does not matter.', 'Seeding any breadth-first search with its source.'),
    N(base + 3, 'Marks node 0 seen straight away.', 'If it were marked later, a neighbour could queue node 0 a second time.', 'Sets the flag at index 0.', 'Marking when a node is queued (not when it is taken out) keeps each node in the queue at most once.', 'The mark-on-enqueue rule of every correct BFS.'),
    N(base + 4, 'Repeats while some node is waiting in the queue.', 'An empty queue means everything reachable from 0 has been taken out and visited.', 'The condition is checked before each round.', 'A for loop over a known count is impossible: the queue grows while it is read.', 'The main loop of any breadth-first search.'),
    N(base + 5, 'Takes the oldest waiting node off the front.', 'First in, first out is what makes the search go level by level.', 'shift removes and returns element 0.', 'Taking from the back instead (pop) would turn this into a depth-first order.', 'Processing jobs, messages or nodes in arrival order.'),
    N(base + 6, 'Appends that node to the BFS order.', 'A node is visited when it leaves the queue.', 'push adds it at the end of the list.', 'Recording on enqueue gives the same order for BFS; recording on dequeue reads more naturally.', 'Logging the order of a level-by-level walk.'),
    N(base + 7, `Walks the node's neighbours in edge order (${nbExpr}).`, 'Each neighbour may be a node the search has not met yet.', 'for...of goes through the neighbour list from first to last.', 'Sorting neighbours first would give a different but also valid order; this listing keeps the typed order.', 'Expanding a node in any graph search.'),
    N(base + 8, 'Checks whether this neighbour is still unseen.', 'Seen nodes are already queued or visited; queueing them again would repeat work and break the order.', '!seen[v] is true only for a node met for the first time.', 'Skipping the check would loop forever on any cycle.', 'Cycle-safe graph walks.'),
    N(base + 9, 'Marks the neighbour seen.', 'From now on no other node will queue it.', 'Sets its flag to true at the moment it is found.', 'Same rule as the start node: mark on enqueue.', 'The mark-on-enqueue rule of every correct BFS.'),
    N(base + 10, 'Adds the neighbour to the back of the queue.', 'It will be visited after everything already waiting, which keeps the levels in order.', 'push appends at the back.', 'A priority queue here would turn the walk into Dijkstra\'s algorithm.', 'Scheduling work in arrival order.'),
    N(base + 14, 'Starts the DFS order empty.', 'Nodes are appended the moment visit reaches them.', 'An array literal that grows as visit runs.', 'Same choice as the BFS list.', 'Recording a depth-first (preorder) walk.'),
    N(base + 15, 'Makes a fresh set of "done" flags for the depth-first walk.', 'The BFS flags are all set by now, so the second walk needs its own.', 'new Array(n).fill(false), one flag per node.', 'Reusing seen after resetting it works too; a new name keeps the two walks apart.', 'Running a second independent search on the same graph.'),
    N(base + 16, 'Defines visit(u), the recursive heart of depth-first search.', 'Depth-first means: go as deep as possible along one neighbour before trying the next.', 'An arrow function that can call itself; the call stack remembers where to come back to.', 'An explicit stack avoids recursion limits on huge graphs; recursion is shorter and matches the idea.', 'Recursive walks over trees, graphs, folders and menus.'),
    N(base + 17, 'Marks u done as soon as visit reaches it.', 'A neighbour further down the path may point back to u; the flag stops that loop.', 'Sets done[u] before looking at any neighbour.', 'Marking after the neighbours would let a cycle call visit(u) again.', 'Every recursive graph walk.'),
    N(base + 18, 'Appends u to the DFS order.', 'Depth-first order is the order nodes are first reached.', 'push adds u at the end.', 'Appending after the loop instead would give postorder, a different list.', 'Preorder walks: printing, copying or numbering nodes.'),
    N(base + 19, `Walks u's neighbours in edge order (${nbExpr}).`, 'Each unvisited neighbour starts a deeper visit.', 'for...of over the same neighbour order the BFS used.', 'Same order as the BFS, so the two outputs differ only because of the walk itself.', 'Expanding a node in a depth-first search.'),
    N(base + 20, 'Visits the neighbour now if it is not done yet.', 'Going deeper immediately is what makes the order depth-first.', 'The recursive call finishes the whole branch before the loop moves on.', 'Collecting neighbours first and visiting later would turn it back into a breadth-first order.', 'Backtracking searches, maze solving, topological sorting.'),
    N(base + 23, 'Starts the depth-first walk at node 0.', 'Both orders are asked from the same start node.', 'One call; the recursion does the rest.', 'Calling visit for every unvisited node would also cover nodes 0 cannot reach (components).', 'Kicking off a recursive search.'),
    N(base + 24, 'Returns both orders.', 'The breadth-first and the depth-first walks are both finished.', 'An object with two arrays.', 'Two separate functions (one per walk) also work; one object keeps them side by side.', 'Returning several results from one routine.'),
  ];
}

const ordersOracle = ({ n, edges }: GraphIn): Orders => {
  const adj = adjacency(n, edges);
  // Breadth-first by whole levels.
  const met = new Set<number>([0]);
  const bfs: number[] = [];
  let level = [0];
  while (level.length > 0) {
    bfs.push(...level);
    const next: number[] = [];
    for (const u of level) {
      for (const v of adj[u] ?? []) {
        if (met.has(v)) continue;
        met.add(v);
        next.push(v);
      }
    }
    level = next;
  }
  // Depth-first with an explicit stack: push neighbours reversed, mark when popped.
  const out: number[] = [];
  const got = new Set<number>();
  const st = [0];
  while (st.length > 0) {
    const u = st.pop() ?? 0;
    if (got.has(u)) continue;
    got.add(u);
    out.push(u);
    for (const v of [...(adj[u] ?? [])].reverse()) if (!got.has(v)) st.push(v);
  }
  return { bfs, dfs: out };
};

const travBrute: Approach<GraphIn, Orders> = {
  key: 'brute',
  name: 'Same walks, scanning the whole edge list for neighbours',
  idea: 'Run the same BFS and DFS, but never build adjacency lists: every time a node needs its neighbours, scan all E edges for the ones that touch it. The orders come out identical; only the cost differs, O(V × E) instead of O(V + E).',
  listing: `function solve({ n, edges }) {
  const neighbours = (u) => {
    const out = [];
    for (const [a, b] of edges) {
      if (a === u) out.push(b);
      else if (b === u) out.push(a);
    }
    return out;
  };
  const seen = new Array(n).fill(false);
  const bfs = [];
  const queue = [0];
  seen[0] = true;
  while (queue.length > 0) {
    const u = queue.shift();
    bfs.push(u);
    for (const v of neighbours(u)) {
      if (!seen[v]) {
        seen[v] = true;
        queue.push(v);
      }
    }
  }
  const dfs = [];
  const done = new Array(n).fill(false);
  const visit = (u) => {
    done[u] = true;
    dfs.push(u);
    for (const v of neighbours(u)) {
      if (!done[v]) visit(v);
    }
  };
  visit(0);
  return { bfs, dfs };
}`,
  syntaxLines: [7, 9, 21, 22, 23, 31, 32, 35],
  notes: [
    travFn,
    N(2, 'Defines neighbours(u), which finds u\'s neighbours by scanning every edge.', 'This version keeps the graph as the raw edge list and searches it on demand.', 'An arrow function closed over edges; it is called once per visited node in each walk.', 'Building adjacency lists once (the optimal approach) turns each lookup into a direct read.', 'Querying raw relation tables without an index, like a SQL scan.'),
    N(3, 'Starts the neighbour list for u empty.', 'Matches are appended as the scan finds them.', 'A new array on every call.', 'Caching the result per node would amount to building adjacency lists.', 'Collecting the results of a filter.'),
    N(4, 'Looks at every edge in typed order.', 'Any edge might touch u, and there is no index telling which.', 'Destructuring names the two endpoints a and b.', 'This full scan is the whole cost difference: E edges every call.', 'Linear scans over unindexed data.'),
    N(5, 'If the edge starts at u, its other end b is a neighbour.', 'Undirected edges can be written either way round.', 'Pushes b, keeping edge order.', 'The same order an adjacency list built in edge order would hold.', 'Reading both directions of an undirected relation.'),
    N(6, 'If the edge ends at u instead, its other end a is the neighbour.', 'The edge counts for u whichever end u is written at.', 'else if: an edge with no self-loop cannot match both ends.', 'Storing each edge twice up front avoids the two-way test.', 'Undirected lookups in an edge table.'),
    N(8, 'Returns u\'s neighbours in edge order.', 'The walks below use this list exactly like an adjacency list.', 'The array built by the scan.', 'Returning a generator would save the array but complicate the listing.', 'Helper functions that answer one lookup.'),
    ...orderNotes(10, 'from the edge scan'),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'Each walk asks for the neighbours of up to V nodes, and every request scans all E edges; no adjacency lists are stored, only flags, the queue and the call stack.' },
  run({ n, edges }, t) {
    t.emit('define', 2, 'Define neighbours(u): scan all the edges each time a neighbour list is needed.', graphViz(n, edges), []);
    return traceOrders(t, n, edges, 10, (u, pic) => {
      const out: number[] = [];
      t.emit('scan', 3, `neighbours(${S(u)}): start an empty list and scan all ${S(edges.length)} edge(s).`, pic(), [['u', u]]);
      for (const [a, b] of edges) {
        const hit = a === u ? 'start' : b === u ? 'end' : 'none';
        t.emit('edge', 4, `Edge ${S(a)}-${S(b)}: ${hit === 'none' ? `it does not touch node ${S(u)}` : `node ${S(u)} is its ${hit}`}.`, pic(), [['a', a], ['b', b]]);
        if (hit === 'start') {
          out.push(b);
          t.emit('found', 5, `Node ${S(u)} is first, so ${S(b)} is a neighbour.`, pic(), [['out', `[${out.join(',')}]`]]);
        } else if (hit === 'end') {
          out.push(a);
          t.emit('found', 6, `Node ${S(u)} is second, so ${S(a)} is a neighbour.`, pic(), [['out', `[${out.join(',')}]`]]);
        }
      }
      t.emit('return', 8, `Neighbours of ${S(u)}: ${list(out)}.`, pic(), [['out', `[${out.join(',')}]`]]);
      return out;
    });
  },
};

export const graphTraversal: AlgorithmDef<GraphIn, Orders> = {
  id: 'graph-traversal',
  title: 'Traversal Techniques',
  source: credit(181, 'Traversal Techniques', 379, 'traversal-techniques'),
  family: 'graph',
  catalogueIds: ['t0181'],
  ...travInput,
  optimalName: 'Adjacency lists, then BFS with a queue and DFS by recursion',
  approaches: [travBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const seen = new Array(n).fill(false);
  const bfs = [];
  const queue = [0];
  seen[0] = true;
  while (queue.length > 0) {
    const u = queue.shift();
    bfs.push(u);
    for (const v of adj[u]) {
      if (!seen[v]) {
        seen[v] = true;
        queue.push(v);
      }
    }
  }
  const dfs = [];
  const done = new Array(n).fill(false);
  const visit = (u) => {
    done[u] = true;
    dfs.push(u);
    for (const v of adj[u]) {
      if (!done[v]) visit(v);
    }
  };
  visit(0);
  return { bfs, dfs };
}`,
  syntaxLines: [6, 18, 19, 20, 28, 29, 32],
  notes: [travFn, ...adjNotes(2), ...orderNotes(7, 'adj[u]')],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the lists touches each edge once; each walk takes every reachable node once and reads each list entry once (2E entries in all). The lists hold 2E entries; flags, queue and call stack hold up to V.' },
  run({ n, edges }, t) {
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    return traceOrders(t, n, edges, 7, (u) => adj[u] ?? []);
  },
  oracle: ordersOracle,
  format: (o) => `BFS: ${o.bfs.join(' ')} | DFS: ${o.dfs.join(' ')}`,
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1 and a list of edges. Starting from node 0, list the nodes in breadth-first order and in depth-first order. Neighbours are always tried in the order their edges were typed.',
    inputFormat: 'n (1 to 8), then the edges as pairs like 0-1, 1-2. The graph is undirected; no self-loops or repeated edges.',
    outputFormat: 'Two lists: the BFS order and the DFS order. Only nodes reachable from 0 appear (the original promises a connected graph, where that is every node).',
    intuition: 'BFS is a ripple: everything one edge away, then two, then three, kept in order by a queue. DFS is a maze walk: follow one path as deep as it goes, then back up to the last junction with an untried branch; recursion does the backing up.',
    bruteForce: 'Honest note: there is no slower "idea" here, because BFS and DFS are the traversals. The brute version runs the same two walks but stores nothing: whenever it needs a node\'s neighbours it scans the whole edge list, which costs O(E) per node, O(V × E) overall.',
    optimal: 'Turn the edge list into adjacency lists once (O(V + E)). Then BFS with a queue and a seen array, marking nodes when they are queued, and DFS with a recursive visit that marks a node before exploring its neighbours. Each node and each list entry is handled once per walk.',
    edgeCases: ['A single node with no edges: both orders are just 0.', 'A cycle: the seen and done flags stop nodes being visited twice.', 'Nodes not reachable from 0 never appear in either order.', 'The typed edge order changes the output: 0-2, 0-1 tries 2 before 1.'],
    mistakes: ['Marking a node seen when it leaves the queue instead of when it joins, so it can be queued twice and printed twice.', 'Building only one direction of each undirected edge.', 'Reusing the BFS flags for the DFS without clearing them, which makes DFS visit only node 0.', 'Expecting neighbours in sorted order when the lists keep edge order.'],
    hints: ['Which structure gives you "oldest first"? Which one gives "newest first"?', 'When exactly should a node be marked, so it can never be added twice?', 'Can you get each node\'s neighbours without searching every edge each time?'],
    interview: 'State the representation first (adjacency lists, O(V + E) space), then write BFS with a queue and DFS recursively, and mention the iterative DFS with a stack for deep graphs. Point out that neighbour order decides the exact output and ask which order is expected.',
  },
  examples: [
    { name: 'Two different orders', raw: { n: '5', edges: '0-3, 0-1, 3-2, 1-4, 2-4' }, why: 'BFS gives 0 3 1 2 4 while DFS dives 0 3 2 4 1: the same graph, two walks.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph: both orders are just node 0.' },
    { name: 'Triangle plus a stranger', raw: { n: '6', edges: '2-0, 0-4, 4-2, 1-5' }, why: 'The triangle shows the flags stopping a cycle; nodes 1, 3 and 5 cannot be reached from 0.' },
    { name: 'Two branches', raw: { n: '6', edges: '0-1, 1-2, 0-3, 3-4, 2-5' }, why: 'BFS alternates between the branches level by level; DFS finishes 1-2-5 before starting 3-4.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: 8, maxEdges: 12 }),
};

// ───────────────────────────── 380 Connected Components ─────────────────────────────

const compInput = graphInput({ maxN: 8, maxEdges: 12, directed: false });
const compFn = N(1, 'Declares solve, which returns how many connected components the graph has.', 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (the node count) and edges (the [u, v] pairs).', 'Returning only the count; returning the groups themselves is a small change to the same walk.', 'Any routine that takes a graph as a node count plus an edge list.');
const showStack = (st: ReadonlyArray<number>) => `[${st.join(',')}]`;

/** Lines `while (stack.length > 0)` … `stack.push(v)` of a stack walk, starting at `line`. */
function stackWalkNotes(line: number, flag: string): LineNote[] {
  return [
    N(line, 'Repeats while some node is waiting on the stack.', 'An empty stack means every node joined to the start has been reached.', 'The condition is checked before each round.', 'A queue here would give breadth-first order; the set of nodes reached is the same.', 'The main loop of an iterative depth-first search.'),
    N(line + 1, 'Takes the most recently added node off the stack.', 'Last in, first out makes the walk go deep before wide.', 'pop removes and returns the last element.', 'Recursion does the same with the call stack but can overflow on long chains.', 'Iterative DFS, undo stacks, backtracking.'),
    N(line + 2, 'Walks the neighbours of that node in edge order.', 'Each neighbour is in the same component and may not be reached yet.', 'for...of over the adjacency list built at the top.', 'Scanning the whole edge list here instead would cost O(E) per node.', 'Expanding a node in any graph search.'),
    N(line + 3, `Checks that the neighbour is not marked in ${flag} yet.`, 'A node already marked is already on the stack or already handled; adding it again would waste work.', `!${flag}[v] is true only for a node met for the first time.`, 'Without the check a cycle would push nodes forever.', 'Cycle-safe graph walks.'),
    N(line + 4, 'Marks the neighbour as reached.', 'Marking when pushed keeps each node on the stack at most once.', `Sets ${flag}[v] to true.`, 'Marking when popped also works but can push a node several times.', 'Mark-on-push, the same rule as BFS\'s mark-on-enqueue.'),
    N(line + 5, 'Pushes the neighbour so its own neighbours are explored later.', 'Its neighbours belong to the same component too.', 'push adds it on top of the stack.', 'Pushing to a queue instead gives BFS with the same result.', 'Growing a search frontier.'),
  ];
}

const compBrute: Approach<GraphIn, number> = {
  key: 'brute',
  name: 'Search again from every node, count the smallest of each group',
  idea: 'For every node s, run a fresh search with fresh flags to find every node s can reach, and note the smallest one. s is the "leader" of its component only when it is that smallest node, so counting leaders counts components. Every component is searched once per member: O(V × (V + E)).',
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  let count = 0;
  for (let s = 0; s < n; s++) {
    const seen = new Array(n).fill(false);
    seen[s] = true;
    const stack = [s];
    let smallest = s;
    while (stack.length > 0) {
      const u = stack.pop();
      smallest = Math.min(smallest, u);
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = true;
          stack.push(v);
        }
      }
    }
    if (smallest === s) count++;
  }
  return count;
}`,
  syntaxLines: [6, 20, 21, 22, 24, 26],
  notes: [
    compFn,
    ...adjNotes(2),
    N(7, 'Starts the component count at zero.', 'It goes up once per leader found.', 'A plain counter.', 'Collecting the leaders in a list would also give their number.', 'Counting things that pass a test.'),
    N(8, 'Tries every node as a start.', 'Each node\'s own search tells whether it leads its component.', 's runs from 0 to n − 1.', 'Skipping nodes already reached (the optimal approach) avoids repeating searches.', 'Asking the same question of every item.'),
    N(9, 'Makes brand-new flags for this search.', 'Each search must start from nothing, so earlier searches cannot hide nodes.', 'new Array(n).fill(false) every time: the repeated cost of this approach.', 'Sharing one set of flags across starts is exactly the optimal idea.', 'Independent searches that must not affect each other.'),
    N(10, 'Marks the start node reached.', 'It must not be pushed again by its own neighbours.', 'Sets seen[s] to true.', 'Same mark-on-push rule as for every other node.', 'Seeding a search.'),
    N(11, 'Puts the start node on the stack.', 'The walk spreads from s.', 'A one-element array used as a stack.', 'A queue would work just as well for reachability.', 'Seeding an iterative DFS.'),
    N(12, 'Remembers s as the smallest node reached so far.', 'The smallest node of a component is a fixed choice of leader that every member can agree on.', 'Starts at s and can only go down.', 'Any fixed rule (largest, first typed) works; smallest is easiest to check.', 'Picking a canonical representative for a group.'),
    ...stackWalkNotes(13, 'seen').slice(0, 2),
    N(15, 'Lowers smallest if u is smaller.', 'By the end it is the smallest node in s\'s whole component.', 'Math.min keeps the lower of the two.', 'Comparing after the search with a scan of seen gives the same answer.', 'Running minimum over a stream.'),
    ...stackWalkNotes(14, 'seen').slice(2),
    N(23, 'Counts s if it is the smallest node of its component.', 'Exactly one node per component passes this test, so each component is counted once.', 'Compares smallest with s.', 'Counting every s would count each component once per member.', 'Counting groups by their canonical member.'),
    N(25, 'Returns the number of leaders, which is the number of components.', 'Every component has exactly one smallest node.', 'The counter built above.', 'Nothing else is needed.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V + E)', reason: 'n searches, each a full walk over up to V nodes and 2E list entries with its own fresh flags; the adjacency lists hold 2E entries.' },
  run({ n, edges }, t) {
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    let count = 0;
    const leaders: number[] = [];
    t.emit('init', 7, 'No component counted yet.', graphViz(n, edges), [['count', 0]]);
    for (let s = 0; s < n; s++) {
      const seen = new Array<boolean>(n).fill(false);
      const stack: number[] = [];
      let cur: number | null = s;
      let smallest = s;
      const pic = (edge: Edge | null = null) => graphViz(n, edges, { current: cur, settled: trueAt(seen), frontier: stack, frontierLabel: 'Stack (top last)', edge, dist: leaders.map((x) => x) });
      t.emit('start', 8, `Search again, this time from node ${S(s)}.`, pic(), [['s', s], ['count', count]]);
      t.emit('fresh', 9, `Fresh flags for the search from ${S(s)}: nothing reached yet.`, pic(), [['seen', 'all false']]);
      seen[s] = true;
      t.emit('mark', 10, `Mark node ${S(s)} reached.`, pic(), [['seen[s]', true]]);
      stack.push(s);
      t.emit('push', 11, `Push node ${S(s)} on the stack.`, pic(), [['stack', showStack(stack)]]);
      t.emit('min', 12, `smallest starts as ${S(s)}.`, pic(), [['smallest', s]]);
      for (;;) {
        t.emit('loop', 13, stack.length > 0 ? `Stack holds ${showStack(stack)}.` : `The stack is empty: the search from ${S(s)} is complete.`, pic(), [['stack', showStack(stack)]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 14, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        smallest = Math.min(smallest, u);
        t.emit('min', 15, `smallest is now ${S(smallest)}.`, pic(), [['smallest', smallest]]);
        for (const v of adj[u] ?? []) {
          t.emit('neighbour', 16, `Neighbour ${S(v)} of node ${S(u)}.`, pic([u, v]), [['v', v]]);
          const fresh = seen[v] !== true;
          t.emit('check', 17, fresh ? `Node ${S(v)} is new in this search.` : `Node ${S(v)} was already reached in this search.`, pic([u, v]), [['seen[v]', !fresh]]);
          if (fresh) {
            seen[v] = true;
            t.emit('mark', 18, `Mark node ${S(v)} reached.`, pic([u, v]), [['seen[v]', true]]);
            stack.push(v);
            t.emit('push', 19, `Push node ${S(v)}.`, pic([u, v]), [['stack', showStack(stack)]]);
          }
        }
      }
      const lead = smallest === s;
      if (lead) {
        count++;
        leaders.push(s);
      }
      cur = s;
      t.emit('leader', 23, lead ? `Node ${S(s)} is the smallest node it can reach: it leads a component. count = ${S(count)}.` : `Node ${S(s)} can reach the smaller node ${S(smallest)}, so its component was already counted.`, pic(), [['smallest', smallest], ['count', count]]);
    }
    t.emit('return', 25, `${S(count)} component(s), led by ${list(leaders)}.`, graphViz(n, edges), [['count', count]]);
    return count;
  },
};

export const connectedComponents: AlgorithmDef<GraphIn, number> = {
  id: 'connected-components',
  title: 'Connected Components',
  source: credit(1032, 'Connected Components', 380, 'connected-components'),
  family: 'graph',
  catalogueIds: ['t1032'],
  ...compInput,
  optimalName: 'One sweep: start a search only from unreached nodes',
  approaches: [compBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const seen = new Array(n).fill(false);
  let count = 0;
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    count++;
    seen[s] = true;
    const stack = [s];
    while (stack.length > 0) {
      const u = stack.pop();
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = true;
          stack.push(v);
        }
      }
    }
  }
  return count;
}`,
  syntaxLines: [6, 20, 21, 22, 23, 25],
  notes: [
    compFn,
    ...adjNotes(2),
    N(7, 'Makes one "seen" flag per node, shared by every search.', 'A node reached by any search belongs to a component already counted.', 'new Array(n).fill(false), made once.', 'Fresh flags per search (the brute approach) repeat work for every member of a component.', 'Labelling items so later passes skip them.'),
    N(8, 'Starts the component count at zero.', 'It goes up once per search started.', 'A plain counter.', 'An array of component ids would also give the count as its largest id.', 'Counting groups.'),
    N(9, 'Looks at every node in turn.', 'An isolated node with no edges is a component too, so no node may be skipped by the loop itself.', 's runs from 0 to n − 1.', 'Looping over edges instead would miss isolated nodes.', 'Making sure every item is covered.'),
    N(10, 'Skips nodes some earlier search already reached.', 'Their component was counted when that search started.', 'continue jumps to the next s.', 'This one test is what turns the brute force into a single sweep.', 'Skipping work that is already done.'),
    N(11, 'Counts a new component.', 'An unreached node cannot belong to any component found so far.', 'Adds one to count.', 'Counting when a search starts, not when it ends.', 'Counting connected regions, friend groups, network islands.'),
    N(12, 'Marks the start node reached.', 'Its neighbours must not push it again.', 'Sets seen[s] to true.', 'Mark-on-push, like every other node.', 'Seeding a search.'),
    N(13, 'Puts the start node on the stack.', 'The walk floods its whole component from here.', 'A one-element array used as a stack.', 'A queue (BFS) reaches the same nodes.', 'Seeding an iterative DFS.'),
    ...stackWalkNotes(14, 'seen'),
    N(24, 'Returns the number of searches started, which is the number of components.', 'Each search covered exactly one whole component, and every node was covered.', 'The counter built above.', 'Nothing else is needed.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'The outer loop looks at each node once; across all searches each node is pushed and popped once and each of the 2E list entries is read once. The lists hold 2E entries, the flags and stack up to V.' },
  run({ n, edges }, t) {
    const adj = traceAdj(t, 2, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    const seen = new Array<boolean>(n).fill(false);
    const comp: Array<number | null> = new Array<number | null>(n).fill(null);
    const stack: number[] = [];
    let count = 0;
    let cur: number | null = null;
    const pic = (edge: Edge | null = null) => graphViz(n, edges, { current: cur, settled: trueAt(seen), frontier: stack, frontierLabel: 'Stack (top last)', edge, dist: comp });
    t.emit('init', 7, 'No node reached yet.', pic(), [['seen', 'all false']]);
    t.emit('init', 8, 'No component counted yet.', pic(), [['count', 0]]);
    for (let s = 0; s < n; s++) {
      cur = s;
      t.emit('start', 9, `Look at node ${S(s)}.`, pic(), [['s', s]]);
      if (seen[s] === true) {
        t.emit('skip', 10, `Node ${S(s)} is in component ${S(comp[s])}, already counted: skip it.`, pic(), [['s', s]]);
        continue;
      }
      t.emit('skip', 10, `Node ${S(s)} has not been reached by any search yet.`, pic(), [['s', s]]);
      count++;
      t.emit('count', 11, `A new component, number ${S(count)}, starts at node ${S(s)}.`, pic(), [['count', count]]);
      seen[s] = true;
      comp[s] = count;
      t.emit('mark', 12, `Mark node ${S(s)} reached.`, pic(), [['seen[s]', true]]);
      stack.push(s);
      t.emit('push', 13, `Push node ${S(s)} on the stack.`, pic(), [['stack', showStack(stack)]]);
      for (;;) {
        t.emit('loop', 14, stack.length > 0 ? `Stack holds ${showStack(stack)}.` : `The stack is empty: component ${S(count)} is complete.`, pic(), [['stack', showStack(stack)]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 15, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        for (const v of adj[u] ?? []) {
          t.emit('neighbour', 16, `Neighbour ${S(v)} of node ${S(u)}.`, pic([u, v]), [['v', v]]);
          const fresh = seen[v] !== true;
          t.emit('check', 17, fresh ? `Node ${S(v)} is new: it joins component ${S(count)}.` : `Node ${S(v)} was already reached.`, pic([u, v]), [['seen[v]', !fresh]]);
          if (fresh) {
            seen[v] = true;
            comp[v] = count;
            t.emit('mark', 18, `Mark node ${S(v)} reached.`, pic([u, v]), [['seen[v]', true]]);
            stack.push(v);
            t.emit('push', 19, `Push node ${S(v)}.`, pic([u, v]), [['stack', showStack(stack)]]);
          }
        }
      }
    }
    cur = null;
    t.emit('return', 24, `${S(count)} component(s) in all.`, pic(), [['count', count]]);
    return count;
  },
  oracle({ n, edges }) {
    // Union-find: start with n groups, each successful union removes one.
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : find(parent[x] ?? x));
    let groups = n;
    for (const [u, v] of edges) {
      const a = find(u);
      const b = find(v);
      if (a !== b) {
        parent[a] = b;
        groups--;
      }
    }
    return groups;
  },
  format: (o) => String(o),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1 and a list of edges. A connected component is a largest group of nodes where every node can reach every other along edges. Count the components; a node with no edges is a component on its own.',
    inputFormat: 'n (1 to 8), then the edges as pairs like 0-1, 1-2. Undirected; no self-loops or repeated edges.',
    outputFormat: 'One whole number: how many connected components there are.',
    intuition: 'Walk through the nodes. The first time you meet a node no search has reached, you have found a new component: count it, then flood out from it and mark everything it reaches, so no other member ever starts a count.',
    bruteForce: 'Search from every node separately with fresh flags and find the smallest node it can reach; a node whose smallest reachable node is itself leads a component, and the leaders are counted. Correct, but every component is searched once per member, O(V × (V + E)).',
    optimal: 'One shared set of flags. Loop over the nodes; skip any already reached, otherwise count a new component and run one DFS (or BFS) from it that marks its whole component. Every node and edge is handled once: O(V + E).',
    edgeCases: ['No edges at all: every node is its own component, so the answer is n.', 'A single node gives 1.', 'A graph that is already connected gives 1, however many edges it has.', 'Isolated nodes in between connected groups each count once.'],
    mistakes: ['Looping over the edges instead of the nodes, which never counts isolated nodes.', 'Adding only one direction of each edge, so a search from the "wrong" end stops early.', 'Resetting the flags for each start node, which repeats work (that is the brute force).'],
    hints: ['If a node was reached by an earlier search, what do you already know about its component?', 'How many searches does it take to cover every node once?', 'Does a node with no edges need any special case?'],
    interview: 'Say "count the search starts": one shared visited array, a DFS or BFS from each unvisited node. Mention union-find as the alternative, which also handles edges arriving one by one, and give O(V + E).',
  },
  examples: [
    { name: 'Three groups', raw: { n: '7', edges: '0-2, 2-5, 1-3, 4-6' }, why: 'Groups {0, 2, 5}, {1, 3} and {4, 6}; later members are skipped by the sweep.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph has one component.' },
    { name: 'No edges', raw: { n: '5', edges: '' }, why: 'Every node is alone, so there are 5 components.' },
    { name: 'Two triangles', raw: { n: '6', edges: '0-1, 1-2, 2-0, 3-4, 4-5, 5-3' }, why: 'Cycles make the search meet nodes it already reached.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: 8, maxEdges: 12, density: rand() < 0.2 ? 0 : 0.1 + rand() * 0.3 }),
};

// ───────────────────────────── 381 Number of provinces ─────────────────────────────

interface Matrix {
  readonly adj: number[][];
}

const matrixEdges = (adj: ReadonlyArray<ReadonlyArray<number>>): Edge[] => adj.flatMap((row, i) => row.flatMap((x, j) => (j > i && x === 1 ? [[i, j] as Edge] : [])));

const provFn = N(1, 'Declares solve, which returns the number of provinces.', 'The playground and the tests call solve with the adjacency matrix.', 'Destructuring names the matrix adj: adj[i][j] is 1 when cities i and j are directly linked.', 'Taking the matrix as given; converting it to lists first is possible but costs the same O(n²) read.', 'Graphs stored as a matrix: small dense networks, distance tables.');
const provN = N(2, 'Reads the number of cities.', 'Every loop below runs over the cities 0 to n − 1.', 'The matrix is n × n, so its row count is n.', 'Caching n avoids reading adj.length in every loop test.', 'Any square-matrix routine.');

const provBrute: Approach<Matrix, number> = {
  key: 'brute',
  name: 'Work out who reaches whom, then count first members',
  idea: 'Grow the matrix into a "reaches" table: for each city k, anyone who reaches k also reaches everyone k reaches (Warshall\'s triple loop). Then a city starts a new province exactly when it reaches no smaller-numbered city. The table costs O(n³) to fill, against O(n²) for one search per province.',
  listing: `function solve({ adj }) {
  const n = adj.length;
  const reach = adj.map((row) => row.slice());
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (reach[i][k] === 1 && reach[k][j] === 1) {
          reach[i][j] = 1;
        }
      }
    }
  }
  let provinces = 0;
  for (let i = 0; i < n; i++) {
    let first = true;
    for (let j = 0; j < i; j++) {
      if (reach[i][j] === 1) first = false;
    }
    if (first) provinces++;
  }
  return provinces;
}`,
  syntaxLines: [9, 10, 11, 12, 18, 20, 22],
  notes: [
    provFn,
    provN,
    N(3, 'Copies the matrix into reach, which will grow into "i can reach j".', 'The copy is filled in; the caller\'s matrix stays as typed.', 'row.slice() copies each row.', 'Writing into adj directly would save the copy but change the input.', 'Working copies before an in-place algorithm.'),
    N(4, 'Lets each city k in turn act as a stepping stone.', 'After stone k, every path whose middle cities are all below k + 1 is known.', 'k runs from 0 to n − 1, outermost.', 'k must be the outer loop; putting it inside gives wrong answers.', 'Warshall\'s and Floyd–Warshall\'s algorithms.'),
    N(5, 'Tries every starting city i.', 'Any city might reach k.', 'i runs over all rows.', 'Nothing cheaper is possible in this table method.', 'Row loop of a matrix update.'),
    N(6, 'Tries every ending city j.', 'Anything k reaches might be newly reachable from i.', 'j runs over all columns.', 'Nothing cheaper is possible in this table method.', 'Column loop of a matrix update.'),
    N(7, 'Checks whether i reaches k and k reaches j.', 'Then i reaches j through k.', 'Two lookups in the table.', 'Skipping the whole j loop when reach[i][k] is 0 is a small speed-up.', 'Chaining relations: "knows someone who knows".'),
    N(8, 'Records that i reaches j.', 'The chain through k proves it.', 'Sets the cell to 1 (it may already be 1).', 'Nothing simpler.', 'Filling a transitive closure table.'),
    N(13, 'Starts the province count at zero.', 'One is added per first member found.', 'A plain counter.', 'Nothing simpler.', 'Counting groups.'),
    N(14, 'Looks at every city i.', 'Each one is checked for being the first of its province.', 'i runs from 0 to n − 1.', 'Nothing simpler.', 'Checking a property of every item.'),
    N(15, 'Assumes i is the smallest city of its province.', 'The scan below disproves it if a smaller city is reachable.', 'A flag set to true.', 'Nothing simpler.', 'Assume-then-disprove checks.'),
    N(16, 'Scans the cities numbered below i.', 'If i reaches any of them, i is not the first of its province.', 'j runs from 0 to i − 1.', 'Only smaller cities matter for this test.', 'Looking back over earlier items.'),
    N(17, 'Clears the flag if i reaches city j.', 'A smaller city in the same province was counted instead.', 'One table lookup.', 'Breaking out early would save a few checks.', 'Disproving an assumption.'),
    N(19, 'Counts i if no smaller city is in its province.', 'Each province has exactly one smallest city.', 'Adds one when the flag is still true.', 'Nothing simpler.', 'Counting groups by their first member.'),
    N(21, 'Returns the number of provinces.', 'Each was counted once, at its smallest city.', 'The counter built above.', 'Nothing else to compute.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'The triple loop over k, i and j fills an n × n table n times; the table itself is a second n × n matrix.' },
  run({ adj }, t) {
    const n = adj.length;
    t.emit('size', 2, `The matrix describes ${S(n)} cit${n === 1 ? 'y' : 'ies'}.`, cellViz(adj, { tone: (v) => (v === 1 ? 'on' : 'off') }), [['n', n]]);
    const reach = adj.map((row) => row.slice());
    const pic = (cur: [number, number] | null = null, deps: Array<[number, number]> = [], hot: Array<[number, number]> = []) =>
      cellViz(reach, { tone: (v, r, c) => (hot.some(([a, b]) => a === r && b === c) ? 'done' : v === 1 ? 'on' : 'off'), current: cur, waiting: deps, waitingLabel: 'the two links being chained' });
    t.emit('copy', 3, 'reach starts as a copy of the direct links.', pic(), [['reach', 'copy of adj']]);
    for (let k = 0; k < n; k++) {
      t.emit('k', 4, `Use city ${S(k)} as a stepping stone.`, pic(), [['k', k]]);
      for (let i = 0; i < n; i++) {
        const ik = reach[i]?.[k] === 1;
        t.emit('i', 5, `From city ${S(i)}: reach[${S(i)}][${S(k)}] is ${ik ? '1' : '0'}.`, pic([i, k]), [['i', i]]);
        t.emit('j', 6, ik ? `Try every j: can ${S(i)} reach it through ${S(k)}?` : `Every j fails the test below, because ${S(i)} cannot reach ${S(k)}.`, pic([i, k]), [['i', i], ['k', k]]);
        if (!ik) {
          t.emit('test', 7, `reach[${S(i)}][${S(k)}] is 0, so the test is false for every j.`, pic([i, k]), [['i', i], ['k', k]]);
          continue;
        }
        for (let j = 0; j < n; j++) {
          const kj = reach[k]?.[j] === 1;
          t.emit('test', 7, kj ? `${S(i)} reaches ${S(k)} and ${S(k)} reaches ${S(j)}.` : `${S(k)} does not reach ${S(j)}: no chain.`, pic([i, j], [[i, k], [k, j]]), [['j', j]]);
          if (kj) {
            const was = reach[i]?.[j] === 1;
            (reach[i] ?? [])[j] = 1;
            t.emit('set', 8, was ? `reach[${S(i)}][${S(j)}] was already 1.` : `New: city ${S(i)} reaches city ${S(j)} (through ${S(k)}).`, pic([i, j], [], was ? [] : [[i, j]]), [['reach[i][j]', 1]]);
          }
        }
      }
    }
    let provinces = 0;
    t.emit('init', 13, 'The table is complete. Now count first members.', pic(), [['provinces', 0]]);
    for (let i = 0; i < n; i++) {
      t.emit('i', 14, `Is city ${S(i)} the smallest city of its province?`, pic(), [['i', i]]);
      let first = true;
      t.emit('assume', 15, `Assume it is, until a smaller city in reach says otherwise.`, pic(), [['first', true]]);
      t.emit('scan', 16, i === 0 ? 'City 0 has no smaller cities to check.' : `Check cities 0 to ${S(i - 1)}.`, pic(), [['i', i]]);
      for (let j = 0; j < i; j++) {
        const r = reach[i]?.[j] === 1;
        if (r) first = false;
        t.emit('check', 17, r ? `City ${S(i)} reaches the smaller city ${S(j)}: not first.` : `City ${S(i)} does not reach city ${S(j)}.`, pic([i, j]), [['first', first]]);
      }
      if (first) provinces++;
      t.emit('count', 19, first ? `City ${S(i)} starts a province. provinces = ${S(provinces)}.` : `City ${S(i)} belongs to a province already counted.`, pic(), [['provinces', provinces]]);
    }
    t.emit('return', 21, `${S(provinces)} province(s).`, pic(), [['provinces', provinces]]);
    return provinces;
  },
};

export const numberOfProvinces: AlgorithmDef<Matrix, number> = {
  id: 'number-of-provinces',
  title: 'Number of provinces',
  source: credit(262, 'Number of provinces', 381, 'number-of-provinces'),
  family: 'graph',
  catalogueIds: ['t0262'],
  fields: [{ name: 'adj', label: 'Adjacency matrix', hint: 'One row per line, 0s and 1s: row i, column j is 1 when cities i and j are linked. Square, symmetric, 1s on the diagonal. Up to 8 × 8.', multiline: true }],
  limits: '1–8 cities, numbered from 0 (row 0 is city 0). The matrix must be square and symmetric with 1 on every diagonal cell. (The original allows hundreds of cities.)',
  parse(raw) {
    const g = bitGrid(raw['adj'], 'adj', 8, 8);
    if (!g.ok) return g;
    const m = g.input;
    const n = m.length;
    if ((m[0]?.length ?? 0) !== n) return err('adj', `The matrix has ${S(n)} rows but ${S(m[0]?.length ?? 0)} columns; it must be square.`);
    for (let i = 0; i < n; i++) {
      if (m[i]?.[i] !== 1) return err('adj', `Row ${S(i + 1)}: every city is linked to itself, so the diagonal cell must be 1.`);
      for (let j = 0; j < n; j++) {
        if (m[i]?.[j] !== m[j]?.[i]) return err('adj', `Cell (${S(i)}, ${S(j)}) differs from cell (${S(j)}, ${S(i)}); links go both ways, so the matrix must be symmetric.`);
      }
    }
    return { ok: true, input: { adj: m } };
  },
  optimalName: 'One search per province over the matrix rows',
  approaches: [provBrute],
  listing: `function solve({ adj }) {
  const n = adj.length;
  const seen = new Array(n).fill(false);
  let provinces = 0;
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    provinces++;
    seen[s] = true;
    const stack = [s];
    while (stack.length > 0) {
      const u = stack.pop();
      for (let v = 0; v < n; v++) {
        if (adj[u][v] === 1 && !seen[v]) {
          seen[v] = true;
          stack.push(v);
        }
      }
    }
  }
  return provinces;
}`,
  syntaxLines: [16, 17, 18, 19, 21],
  notes: [
    provFn,
    provN,
    N(3, 'Makes one "seen" flag per city, shared by every search.', 'A city reached by any search is in a province already counted.', 'new Array(n).fill(false).', 'A fresh table per city would repeat work, like the brute approach.', 'Marking items so later passes skip them.'),
    N(4, 'Starts the province count at zero.', 'One is added per search started.', 'A plain counter.', 'Nothing simpler.', 'Counting groups.'),
    N(5, 'Looks at every city in turn.', 'A city linked to nobody is a province by itself, so every city must be looked at.', 's runs from 0 to n − 1.', 'Nothing simpler.', 'Covering every item once.'),
    N(6, 'Skips cities an earlier search already reached.', 'Their province is already counted.', 'continue moves to the next s.', 'This skip is what keeps the total work at O(n²).', 'Skipping work already done.'),
    N(7, 'Counts a new province.', 'An unreached city cannot be in any province found so far.', 'Adds one to provinces.', 'Counting at the start of each search.', 'Counting connected groups.'),
    N(8, 'Marks the start city reached.', 'Its neighbours must not push it again.', 'Sets seen[s] to true.', 'Mark-on-push, like every other city.', 'Seeding a search.'),
    N(9, 'Puts the start city on the stack.', 'The search floods its province from here.', 'A one-element array used as a stack.', 'A queue gives BFS with the same result.', 'Seeding an iterative DFS.'),
    N(10, 'Repeats while some city is waiting on the stack.', 'An empty stack means the whole province is marked.', 'Checked before each round.', 'Recursion also works; an explicit stack cannot overflow.', 'The main loop of an iterative DFS.'),
    N(11, 'Takes the most recently pushed city.', 'Its row of the matrix lists its direct links.', 'pop removes the last element.', 'shift (a queue) would visit level by level instead.', 'Iterative depth-first search.'),
    N(12, 'Reads u\'s whole row: every possible neighbour v.', 'A matrix has no neighbour list, so every column must be checked.', 'v runs from 0 to n − 1.', 'Adjacency lists would skip the zeros, but building them also costs n² from a matrix.', 'Walking a dense graph stored as a matrix.'),
    N(13, 'Checks that u and v are linked and v is not reached yet.', 'Linked cities share a province; reached ones are already handled.', 'Reads the cell first, then the flag.', 'The diagonal (u, u) is 1 but u is already seen, so it is skipped.', 'Neighbour tests in a matrix graph.'),
    N(14, 'Marks v reached.', 'So no other city pushes it again.', 'Sets seen[v] to true.', 'Mark-on-push keeps each city on the stack at most once.', 'Every graph search.'),
    N(15, 'Pushes v so its own links are explored.', 'Cities linked to v are in the same province too.', 'push adds it on top.', 'Nothing simpler.', 'Growing a search frontier.'),
    N(20, 'Returns the number of provinces.', 'Each search covered one whole province, and every city was covered.', 'The counter built above.', 'Nothing else to compute.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each city is popped once and its whole row of n cells is read, n × n reads in all; the flags and the stack hold at most n cities.' },
  run({ adj }, t) {
    const n = adj.length;
    const edges = matrixEdges(adj);
    const seen = new Array<boolean>(n).fill(false);
    const prov: Array<number | null> = new Array<number | null>(n).fill(null);
    const stack: number[] = [];
    let cur: number | null = null;
    const pic = (edge: Edge | null = null) => graphViz(n, edges, { current: cur, settled: trueAt(seen), frontier: stack, frontierLabel: 'Stack (top last)', edge, dist: prov });
    t.emit('size', 2, `${S(n)} cit${n === 1 ? 'y' : 'ies'}, drawn as a graph: one line per 1 above the diagonal.`, pic(), [['n', n]]);
    t.emit('init', 3, 'No city reached yet.', pic(), [['seen', 'all false']]);
    let provinces = 0;
    t.emit('init', 4, 'No province counted yet.', pic(), [['provinces', 0]]);
    for (let s = 0; s < n; s++) {
      cur = s;
      t.emit('start', 5, `Look at city ${S(s)}.`, pic(), [['s', s]]);
      if (seen[s] === true) {
        t.emit('skip', 6, `City ${S(s)} is in province ${S(prov[s])}, already counted: skip it.`, pic(), [['s', s]]);
        continue;
      }
      t.emit('skip', 6, `City ${S(s)} has not been reached yet.`, pic(), [['s', s]]);
      provinces++;
      t.emit('count', 7, `A new province, number ${S(provinces)}, starts at city ${S(s)}.`, pic(), [['provinces', provinces]]);
      seen[s] = true;
      prov[s] = provinces;
      t.emit('mark', 8, `Mark city ${S(s)} reached.`, pic(), [['seen[s]', true]]);
      stack.push(s);
      t.emit('push', 9, `Push city ${S(s)}.`, pic(), [['stack', showStack(stack)]]);
      for (;;) {
        t.emit('loop', 10, stack.length > 0 ? `Stack holds ${showStack(stack)}.` : `The stack is empty: province ${S(provinces)} is complete.`, pic(), [['stack', showStack(stack)]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 11, `Pop city ${S(u)} and read its row: ${(adj[u] ?? []).join(' ')}.`, pic(), [['u', u]]);
        for (let v = 0; v < n; v++) {
          t.emit('col', 12, `Column ${S(v)} of row ${S(u)}.`, pic(u === v ? null : [u, v]), [['v', v]]);
          const linked = adj[u]?.[v] === 1;
          const fresh = linked && seen[v] !== true;
          t.emit('check', 13, !linked ? `adj[${S(u)}][${S(v)}] is 0: no direct link.` : fresh ? `Cities ${S(u)} and ${S(v)} are linked and ${S(v)} is new.` : `Linked, but city ${S(v)} is already reached.`, pic(u === v ? null : [u, v]), [['adj[u][v]', adj[u]?.[v] ?? 0]]);
          if (fresh) {
            seen[v] = true;
            prov[v] = provinces;
            t.emit('mark', 14, `Mark city ${S(v)} reached.`, pic([u, v]), [['seen[v]', true]]);
            stack.push(v);
            t.emit('push', 15, `Push city ${S(v)}.`, pic([u, v]), [['stack', showStack(stack)]]);
          }
        }
      }
    }
    cur = null;
    t.emit('return', 20, `${S(provinces)} province(s).`, pic(), [['provinces', provinces]]);
    return provinces;
  },
  oracle({ adj }) {
    // Union-find over the 1s above the diagonal.
    const parent = adj.map((_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : find(parent[x] ?? x));
    adj.forEach((row, i) => row.forEach((x, j) => {
      if (x === 1) parent[find(i)] = find(j);
    }));
    return parent.filter((_, i) => find(i) === i).length;
  },
  format: (o) => String(o),
  teaching: {
    statement: 'There are n cities, numbered 0 to n − 1. An n × n matrix says which pairs are directly linked (1) and which are not (0). Cities linked directly or through other cities form one province. Count the provinces.',
    inputFormat: 'The adjacency matrix, one row per line of 0s and 1s. It is square, symmetric, and has 1 on the diagonal (every city is linked to itself).',
    outputFormat: 'One whole number: the number of provinces.',
    intuition: 'A province is a connected component of the graph the matrix describes. Count components the usual way: sweep the cities, and each time you meet an unreached one, count it and flood out to mark its whole province.',
    bruteForce: 'Fill a "who reaches whom" table with Warshall\'s triple loop (if i reaches k and k reaches j, then i reaches j), then count the cities that reach no smaller-numbered city. Correct, but O(n³).',
    optimal: 'Keep one seen flag per city. For each unreached city, count a province and run a DFS that reads the city\'s row of the matrix to find its links. Each city\'s row is read once: O(n²), which is the size of the input itself.',
    edgeCases: ['A single city is one province.', 'An identity matrix (nobody linked) gives n provinces.', 'Cities linked only through a chain (0-1, 1-2, 2-3) are still one province.', 'The diagonal 1s must not count as links to new cities.'],
    mistakes: ['Counting the 1s in the matrix instead of the groups they form.', 'Treating only direct links as one province and forgetting chains through other cities.', 'Numbering cities from 1 in the code while the matrix rows start at 0.'],
    hints: ['What is a province in graph words?', 'How do you find a city\'s neighbours when the graph is a matrix?', 'Why is O(n²) the best you can hope for here?'],
    interview: 'Say it is connected components on an adjacency matrix. Give the DFS over rows in O(n²) (optimal, since the input has n² cells), and offer union-find over the upper triangle as an alternative.',
  },
  examples: [
    { name: 'Three provinces', raw: { adj: '1 0 0 1 0\n0 1 0 0 1\n0 0 1 0 0\n1 0 0 1 0\n0 1 0 0 1' }, why: 'Pairs {0, 3} and {1, 4}, and city 2 alone.' },
    { name: 'Single city', raw: { adj: '1' }, why: 'The smallest input: one province.' },
    { name: 'A chain', raw: { adj: '1 1 0 0\n1 1 1 0\n0 1 1 1\n0 0 1 1' }, why: 'City 0 and city 3 are not directly linked but are in one province through 1 and 2.' },
    { name: 'Nobody linked', raw: { adj: '1 0 0\n0 1 0\n0 0 1' }, why: 'Only the diagonal: every city is its own province.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const p = rand() < 0.2 ? 0 : 0.1 + rand() * 0.35;
    const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (rand() < p) {
          (m[i] ?? [])[j] = 1;
          (m[j] ?? [])[i] = 1;
        }
      }
    }
    return { adj: gridText(m) };
  },
};

// ───────────────────────────── 383 Flood fill algorithm ─────────────────────────────

interface Fill {
  readonly image: number[][];
  readonly sr: number;
  readonly sc: number;
  readonly newColor: number;
}

const showGrid = (g: ReadonlyArray<ReadonlyArray<number>>) => g.map((row) => row.join(' ')).join(' / ');
const fillFn = N(1, 'Declares solve, which returns the image after the fill.', 'The playground and the tests call solve with the image, the start pixel and the new colour.', 'Destructuring names the image (rows of colour numbers), the start row sr, start column sc and newColor.', 'Returning the image keeps the function usable in an expression; the fill itself is the point.', 'Paint-bucket tools, region recolouring, map editors.');
const oldNote = N(2, 'Remembers the colour of the start pixel.', 'Only pixels of this colour, joined to the start, are repainted.', 'Reads image[sr][sc] before anything changes it.', 'Reading it later would see the new colour and lose the original.', 'Saving a value before overwriting it.');

const fillBrute: Approach<Fill, number[][]> = {
  key: 'brute',
  name: 'Grow the filled area by repeated sweeps',
  idea: 'Mark the start pixel filled. Then sweep the whole image again and again: any pixel of the old colour that touches a filled pixel becomes filled. Stop when a sweep adds nothing, then paint the filled pixels. A winding region needs one sweep per bend, so the cost can reach O((R × C)²).',
  listing: `function solve({ image, sr, sc, newColor }) {
  const old = image[sr][sc];
  const rows = image.length, cols = image[0].length;
  const filled = image.map((row) => row.map(() => false));
  filled[sr][sc] = true;
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (filled[r][c] || image[r][c] !== old) continue;
        const near = [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].some(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && filled[y][x]);
        if (near) {
          filled[r][c] = true;
          changed = true;
        }
      }
    }
  }
  return image.map((row, r) => row.map((v, c) => (filled[r][c] ? newColor : v)));
}`,
  syntaxLines: [16, 17, 18, 19, 21],
  notes: [
    fillFn,
    oldNote,
    N(3, 'Reads the size of the image.', 'Neighbours must be checked against the edges.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length in each test.', 'Any grid algorithm.'),
    N(4, 'Makes a "filled" flag per pixel, all false.', 'Colours alone cannot tell filled pixels apart: the new colour may already appear elsewhere.', 'A table of false values the same shape as the image.', 'Painting as you go would confuse old pixels of the new colour with filled ones.', 'Separate visited tables in grid searches.'),
    N(5, 'Marks the start pixel filled.', 'The region grows outward from it.', 'Sets filled[sr][sc] to true.', 'Nothing simpler.', 'Seeding a region-growing pass.'),
    N(6, 'Sets changed so the first sweep runs.', 'Sweeps repeat until one adds nothing.', 'A flag tested by the while loop.', 'A do...while loop would avoid the starting true.', 'Repeat-until-stable loops.'),
    N(7, 'Sweeps again while the last sweep filled something.', 'A sweep that fills nothing means the region is complete.', 'The flag is cleared at the start of each sweep.', 'This repetition is the waste: the queue in the optimal approach visits each pixel once.', 'Fixed-point iteration.'),
    N(8, 'Assumes this sweep will fill nothing.', 'Any new filled pixel sets it back to true.', 'Clears the flag.', 'Nothing simpler.', 'Detecting convergence.'),
    N(9, 'Walks the rows top to bottom.', 'Every pixel gets a chance to join the region.', 'Together with the next line, a row-major sweep.', 'The order changes how many sweeps are needed, not the result.', 'Sweeping a grid.'),
    N(10, 'Walks the columns left to right.', 'Together with the row loop this reaches every pixel.', 'rows × cols pixels per sweep.', 'Nothing simpler.', 'Inner loop of a grid sweep.'),
    N(11, 'Skips pixels already filled or of another colour.', 'Only unfilled pixels of the old colour can join.', 'continue moves to the next pixel.', 'Nothing simpler.', 'Filtering candidates in a sweep.'),
    N(12, 'Checks whether any of the four neighbours is filled.', 'A pixel of the old colour touching the region is part of it.', 'some() stops at the first filled neighbour inside the image.', 'Diagonal neighbours are not checked: the fill spreads in 4 directions only.', 'Neighbour tests in region growing.'),
    N(13, 'Acts only when a filled neighbour was found.', 'Otherwise the pixel may still join in a later sweep.', 'A plain if on the result of some().', 'Nothing simpler.', 'Conditional updates.'),
    N(14, 'Marks the pixel filled.', 'It touches the region and has the old colour.', 'Sets filled[r][c] to true.', 'Nothing simpler.', 'Growing a region.'),
    N(15, 'Records that this sweep added a pixel.', 'Its neighbours may join in the next sweep.', 'Sets the flag to true.', 'Nothing simpler.', 'Convergence flags.'),
    N(20, 'Returns a new image with every filled pixel painted.', 'The region is complete; other pixels keep their colours.', 'map builds new rows; filled pixels get newColor.', 'Painting in place would also work once the flags are final.', 'Applying a mask to an image.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Each sweep reads every pixel and its neighbours, and a snaking region can need about one sweep per pixel along its path; the flag table is the size of the image.' },
  run({ image, sr, sc, newColor }, t) {
    const rows = image.length;
    const cols = image[0]?.length ?? 0;
    const old = image[sr]?.[sc] ?? 0;
    const filled = image.map((row) => row.map(() => false));
    const pic = (cur: [number, number] | null = null) => cellViz(image, { tone: (_v, r, c) => (filled[r]?.[c] === true ? 'done' : image[r]?.[c] === old ? 'on' : 'plain'), current: cur });
    t.emit('old', 2, `The start pixel (${S(sr)}, ${S(sc)}) has colour ${S(old)}.`, pic([sr, sc]), [['old', old]]);
    t.emit('size', 3, `The image is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('flags', 4, 'No pixel is filled yet.', pic(), [['filled', 'all false']]);
    (filled[sr] ?? [])[sc] = true;
    t.emit('seed', 5, `Mark the start pixel (${S(sr)}, ${S(sc)}) filled.`, pic([sr, sc]), [['filled[sr][sc]', true]]);
    let changed = true;
    t.emit('flag', 6, 'changed starts true so the first sweep runs.', pic(), [['changed', true]]);
    let sweep = 0;
    for (;;) {
      t.emit('sweep', 7, changed ? `Run sweep ${S(sweep + 1)}.` : `Sweep ${S(sweep)} filled nothing new: the region is complete.`, pic(), [['changed', changed]]);
      if (!changed) break;
      sweep++;
      changed = false;
      t.emit('reset', 8, 'Assume this sweep fills nothing until a pixel joins.', pic(), [['changed', false]]);
      for (let r = 0; r < rows; r++) {
        t.emit('row', 9, `Sweep ${S(sweep)}, row ${S(r)}.`, pic(), [['r', r]]);
        t.emit('cols', 10, `Walk the ${S(cols)} pixel(s) of row ${S(r)}.`, pic(), [['r', r]]);
        for (let c = 0; c < cols; c++) {
          const done = filled[r]?.[c] === true;
          const v = image[r]?.[c] ?? 0;
          if (done || v !== old) {
            t.emit('skip', 11, done ? `(${S(r)}, ${S(c)}) is already filled.` : `(${S(r)}, ${S(c)}) has colour ${S(v)}, not ${S(old)}: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
            continue;
          }
          t.emit('candidate', 11, `(${S(r)}, ${S(c)}) has the old colour and is not filled yet.`, pic([r, c]), [['r', r], ['c', c]]);
          const near = ([[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Array<[number, number]>).some(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && filled[y]?.[x] === true);
          t.emit('near', 12, near ? `It touches a filled pixel.` : 'None of its four neighbours is filled yet.', pic([r, c]), [['near', near]]);
          t.emit('test', 13, near ? `So (${S(r)}, ${S(c)}) joins the region.` : `So (${S(r)}, ${S(c)}) waits for a later sweep.`, pic([r, c]), [['near', near]]);
          if (near) {
            (filled[r] ?? [])[c] = true;
            t.emit('fill', 14, `Mark (${S(r)}, ${S(c)}) filled.`, pic([r, c]), [['filled[r][c]', true]]);
            changed = true;
            t.emit('changed', 15, 'Something was filled, so another sweep will run.', pic([r, c]), [['changed', true]]);
          }
        }
      }
    }
    const out = image.map((row, r) => row.map((v, c) => (filled[r]?.[c] === true ? newColor : v)));
    t.emit('return', 20, `Paint the filled pixels ${S(newColor)}: ${showGrid(out)}.`, cellViz(out, { tone: (_v, r, c) => (filled[r]?.[c] === true ? 'done' : 'plain') }), [['image', showGrid(out)]]);
    return out;
  },
};

export const floodFill: AlgorithmDef<Fill, number[][]> = {
  id: 'flood-fill',
  title: 'Flood fill algorithm',
  source: credit(179, 'Flood fill algorithm', 383, 'flood-fill-algorithm'),
  family: 'graph',
  catalogueIds: ['t0179'],
  fields: [
    { name: 'image', label: 'Image', hint: 'One row per line, one digit (colour 0 to 9) per pixel. Up to 5 × 5.', multiline: true },
    { name: 'sr', label: 'Start row', hint: 'Row of the pixel to start from, counting from 0.' },
    { name: 'sc', label: 'Start column', hint: 'Column of the pixel to start from, counting from 0.' },
    { name: 'newColor', label: 'New colour', hint: 'A colour from 0 to 9.' },
  ],
  limits: '1–5 rows, 1–5 columns, colours 0 to 9; rows and columns are counted from 0. (The original allows images up to 500 × 500.)',
  parse(raw) {
    const g = gridOf(raw['image'], 'image', { maxR: 5, maxC: 5, lo: 0, hi: 9 });
    if (!g.ok) return g;
    const sr = intValue(raw['sr'], 'sr', 0, g.input.length - 1);
    if (!sr.ok) return sr;
    const sc = intValue(raw['sc'], 'sc', 0, (g.input[0]?.length ?? 1) - 1);
    if (!sc.ok) return sc;
    const nc = intValue(raw['newColor'], 'newColor', 0, 9);
    if (!nc.ok) return nc;
    return { ok: true, input: { image: g.input, sr: sr.input, sc: sc.input, newColor: nc.input } };
  },
  optimalName: 'Breadth-first fill from the start pixel',
  approaches: [fillBrute],
  listing: `function solve({ image, sr, sc, newColor }) {
  const old = image[sr][sc];
  if (old === newColor) return image;
  const rows = image.length, cols = image[0].length;
  image[sr][sc] = newColor;
  const queue = [[sr, sc]];
  while (queue.length > 0) {
    const [r, c] = queue.shift();
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y >= 0 && y < rows && x >= 0 && x < cols && image[y][x] === old) {
        image[y][x] = newColor;
        queue.push([y, x]);
      }
    }
  }
  return image;
}`,
  syntaxLines: [13, 14, 15, 17],
  notes: [
    fillFn,
    oldNote,
    N(3, 'Returns at once if the new colour equals the old one.', 'Painting would change nothing, and the "=== old" test below would keep finding repainted pixels forever.', 'A guard before any work.', 'A separate visited table also prevents the loop, at the cost of extra memory.', 'Guarding against no-op updates that would loop.'),
    N(4, 'Reads the size of the image.', 'Neighbours must be checked against the edges.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length in each test.', 'Any grid algorithm.'),
    N(5, 'Paints the start pixel.', 'Painting doubles as the "visited" mark: a painted pixel no longer has the old colour.', 'One assignment into the image.', 'A separate visited table is not needed once the guard on line 3 holds.', 'Marking cells by changing them in place.'),
    N(6, 'Starts a queue with the start pixel.', 'The fill spreads outward from it, nearest pixels first.', 'Each entry is a [row, column] pair.', 'Recursion (DFS) is shorter but can overflow on big images; a queue cannot.', 'Breadth-first search on grids.'),
    N(7, 'Repeats while painted pixels wait to spread further.', 'An empty queue means the whole region is painted.', 'Checked before each round.', 'Nothing simpler.', 'The main loop of a BFS.'),
    N(8, 'Takes the oldest waiting pixel.', 'Its neighbours are checked next.', 'shift removes the front; destructuring names its row and column.', 'A head index avoids shift\'s cost on big images.', 'Taking the next item in a BFS.'),
    N(9, 'Looks at the four pixels beside it.', 'The fill spreads up, down, left and right only.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Adding diagonals would make an 8-direction fill, which is a different problem.', 'Grid neighbour enumeration.'),
    N(10, 'Keeps neighbours inside the image that still have the old colour.', 'Only same-coloured, connected pixels belong to the region.', 'Bounds first, then the colour, so nothing is read out of range.', 'The order of the && tests matters.', 'Region tests in paint-bucket tools.'),
    N(11, 'Paints that neighbour.', 'It joins the region and is marked visited by its new colour.', 'One assignment of newColor into the image.', 'Painting when queued, not when taken out, keeps each pixel in the queue once.', 'Mark-on-enqueue.'),
    N(12, 'Queues it so its own neighbours are checked.', 'The region may continue beyond it.', 'push adds it at the back.', 'A stack here would make the fill depth-first with the same result.', 'Growing a search frontier.'),
    N(16, 'Returns the painted image.', 'Every pixel of the region now has the new colour.', 'The same array, changed in place.', 'Returning a copy would leave the caller\'s image unchanged.', 'Ending an in-place update.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'Each pixel is painted and queued at most once and checks four neighbours; the queue can hold up to R × C pixels.' },
  run({ image: input, sr, sc, newColor }, t) {
    const image = input.map((row) => row.slice());
    const rows = image.length;
    const cols = image[0]?.length ?? 0;
    const old = image[sr]?.[sc] ?? 0;
    const painted = image.map((row) => row.map(() => false));
    let queue: Array<[number, number]> = [];
    const pic = (cur: [number, number] | null = null) => cellViz(image, { tone: (_v, r, c) => (painted[r]?.[c] === true ? 'done' : image[r]?.[c] === old && old !== newColor ? 'on' : 'plain'), current: cur, waiting: queue });
    t.emit('old', 2, `The start pixel (${S(sr)}, ${S(sc)}) has colour ${S(old)}.`, pic([sr, sc]), [['old', old]]);
    if (old === newColor) {
      t.emit('same', 3, `The new colour is also ${S(old)}: nothing would change, so return the image as it is.`, pic([sr, sc]), [['newColor', newColor]]);
      return image;
    }
    t.emit('same', 3, `The new colour ${S(newColor)} differs from ${S(old)}, so there is work to do.`, pic([sr, sc]), [['newColor', newColor]]);
    t.emit('size', 4, `The image is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    (image[sr] ?? [])[sc] = newColor;
    (painted[sr] ?? [])[sc] = true;
    t.emit('paint', 5, `Paint the start pixel ${S(newColor)}.`, pic([sr, sc]), [['image[sr][sc]', newColor]]);
    queue = [[sr, sc]];
    t.emit('queue', 6, 'The queue starts with the start pixel.', pic([sr, sc]), [['queue', 1]]);
    for (;;) {
      t.emit('loop', 7, queue.length > 0 ? `${S(queue.length)} painted pixel(s) wait to spread.` : 'The queue is empty: the whole region is painted.', pic(), [['queue', queue.length]]);
      if (queue.length === 0) break;
      const [r, c] = queue.shift() ?? [0, 0];
      t.emit('dequeue', 8, `Take (${S(r)}, ${S(c)}) from the front.`, pic([r, c]), [['r', r], ['c', c]]);
      const hits = ([[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Array<[number, number]>).filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && image[y]?.[x] === old);
      t.emit('around', 9, hits.length === 0 ? `None of the four neighbours of (${S(r)}, ${S(c)}) still has colour ${S(old)}.` : `Neighbours of (${S(r)}, ${S(c)}) with colour ${S(old)}: ${hits.map(([y, x]) => `(${S(y)}, ${S(x)})`).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of hits) {
        t.emit('match', 10, `(${S(y)}, ${S(x)}) is inside the image and still colour ${S(old)}.`, pic([y, x]), [['y', y], ['x', x]]);
        (image[y] ?? [])[x] = newColor;
        (painted[y] ?? [])[x] = true;
        t.emit('paint', 11, `Paint (${S(y)}, ${S(x)}) ${S(newColor)}.`, pic([y, x]), [['image[y][x]', newColor]]);
        queue.push([y, x]);
        t.emit('enqueue', 12, `Queue (${S(y)}, ${S(x)}) to spread from it later.`, pic([y, x]), [['queue', queue.length]]);
      }
    }
    t.emit('return', 16, `The filled image: ${showGrid(image)}.`, pic(), [['image', showGrid(image)]]);
    return image;
  },
  oracle({ image, sr, sc, newColor }) {
    // Recursive depth-first fill on a copy, with its own visited set.
    const out = image.map((row) => row.slice());
    const old = image[sr]?.[sc];
    const been = new Set<string>();
    const go = (r: number, c: number): void => {
      if (image[r]?.[c] === undefined || image[r]?.[c] !== old || been.has(`${S(r)},${S(c)}`)) return;
      been.add(`${S(r)},${S(c)}`);
      (out[r] ?? [])[c] = newColor;
      go(r - 1, c);
      go(r + 1, c);
      go(r, c - 1);
      go(r, c + 1);
    };
    go(sr, sc);
    return out;
  },
  format: (o) => o.map((row) => row.join(' ')).join('\n'),
  teaching: {
    statement: 'An image is a grid of colour numbers. Starting from one pixel, repaint it and every pixel of the same original colour that is connected to it through up, down, left or right steps, using a new colour. Return the image afterwards.',
    inputFormat: 'The image, one row per line of digits 0 to 9; the start row and column (from 0); the new colour.',
    outputFormat: 'The image after the fill, one row per line.',
    intuition: 'It is the paint-bucket tool. The region is a connected component of same-coloured pixels around the start; flood out from the start and paint as you go. Painting a pixel also tells you it was visited, because it no longer has the old colour.',
    bruteForce: 'Mark the start filled, then sweep the whole image repeatedly, filling any old-coloured pixel next to a filled one, until a sweep adds nothing. Correct, but a winding region needs many sweeps over the whole image.',
    optimal: 'If the new colour equals the old one, return at once. Otherwise paint the start pixel and run a BFS: take a pixel, paint and queue each in-bounds neighbour that still has the old colour. Each pixel is painted once: O(R × C).',
    edgeCases: ['The new colour equals the start colour: the image comes back unchanged.', 'A single pixel image: only that pixel changes.', 'Same-coloured pixels touching only at a corner are not part of the region.', 'The region can reach the image border; the bounds checks stop it there.'],
    mistakes: ['Forgetting the same-colour guard, so repainted pixels still match "old" and the fill never ends.', 'Comparing neighbours with the new colour instead of the remembered old colour.', 'Spreading diagonally, which repaints pixels that only touch at corners.'],
    hints: ['Which pixels exactly must change? How are they connected to the start?', 'After you paint a pixel, can it be mistaken for an unvisited one?', 'What happens if the new colour is the same as the old one?'],
    interview: 'Call it a connected-component search on a grid, write the BFS or DFS, and raise the same-colour case before the interviewer does. Mention that recursion depth can reach R × C, which is why an explicit queue or stack is safer on big images.',
  },
  examples: [
    { name: 'Repaint a bent region', raw: { image: '3 3 1\n3 1 1\n1 1 2', sr: '1', sc: '1', newColor: '5' }, why: 'Five 1s are joined around the bend and become 5; the 3s and the 2 stay.' },
    { name: 'Same colour', raw: { image: '4 4\n4 0', sr: '0', sc: '0', newColor: '4' }, why: 'The new colour equals the old one, so nothing changes.' },
    { name: 'Single pixel', raw: { image: '7', sr: '0', sc: '0', newColor: '2' }, why: 'The smallest image: the one pixel is repainted.' },
    { name: 'Corners do not count', raw: { image: '2 0 2\n0 2 0\n2 0 2', sr: '1', sc: '1', newColor: '9' }, why: 'The centre 2 touches the other 2s only at corners, so only the centre changes.' },
  ],
  generate(rand) {
    const image = randomGrid(rand, { maxR: 5, maxC: 5, values: [0, 1, 2, 3], weights: [3, 3, 1, 1] });
    const rows = image.split('\n');
    const sr = randInt(rand, 0, rows.length - 1);
    const sc = randInt(rand, 0, (rows[0]?.split(' ').length ?? 1) - 1);
    const newColor = rand() < 0.15 ? Number(rows[sr]?.split(' ')[sc] ?? 0) : randInt(rand, 0, 9);
    return { image, sr: S(sr), sc: S(sc), newColor: S(newColor) };
  },
};

// ───────────────────────────── 384 Number of enclaves ─────────────────────────────

interface Land {
  readonly grid: number[][];
}

const onEdge = (r: number, c: number, rows: number, cols: number) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
const cellAt = (r: number, c: number) => `(${S(r)}, ${S(c)})`;
const enclFn = N(1, 'Declares solve, which returns how many land cells cannot walk off the map.', 'The playground and the tests call solve with the map.', 'grid is an array of rows of 1 (land) and 0 (water); it is only read, never changed.', 'Keeping marks in a separate table leaves the map as typed.', 'Region analysis on grids: closed areas, trapped water, sealed rooms.');
const enclSize = N(2, 'Reads the size of the map.', 'The border is row 0, column 0, the last row and the last column.', 'All rows are the same width, so row 0 gives the column count.', 'Caching the sizes instead of reading .length in each test.', 'Any grid algorithm.');

const enclBrute: Approach<Land, number> = {
  key: 'brute',
  name: 'Search from every land cell for a way out',
  idea: 'For each land cell, run its own BFS with fresh marks and stop as soon as it reaches a border cell. Cells whose search never reaches the border are counted. Every cell of a region repeats the same search, so the cost is O((R × C)²).',
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) continue;
      const seen = grid.map((row) => row.map(() => false));
      seen[r][c] = true;
      const queue = [[r, c]];
      let escapes = false;
      while (queue.length > 0 && !escapes) {
        const [y, x] = queue.shift();
        if (y === 0 || x === 0 || y === rows - 1 || x === cols - 1) escapes = true;
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            queue.push([ny, nx]);
          }
        }
      }
      if (!escapes) count++;
    }
  }
  return count;
}`,
  syntaxLines: [18, 19, 20, 22, 23, 25],
  notes: [
    enclFn,
    enclSize,
    N(3, 'Starts the count of trapped land cells at zero.', 'One is added per cell whose search finds no way out.', 'A plain counter.', 'Nothing simpler.', 'Counting items that pass a test.'),
    N(4, 'Walks the rows top to bottom.', 'Every land cell gets its own search.', 'Together with the next line, a row-major scan.', 'Nothing simpler.', 'Visiting every cell of a grid.'),
    N(5, 'Walks the columns left to right.', 'Together with the row loop this reaches every cell.', 'rows × cols cells.', 'Nothing simpler.', 'Inner loop of a grid scan.'),
    N(6, 'Skips water cells.', 'Only land cells are counted or searched from.', 'continue moves to the next cell.', 'Nothing simpler.', 'Filtering the start points of a search.'),
    N(7, 'Makes fresh "seen" marks for this cell\'s search.', 'Each search must start clean, or an earlier search would block it.', 'A new table of false values every time: the repeated cost of this approach.', 'Sharing one table across searches is the step towards the optimal idea.', 'Independent searches that must not affect each other.'),
    N(8, 'Marks the start cell seen.', 'Its neighbours must not queue it again.', 'Sets seen[r][c] to true.', 'Mark-on-enqueue, like every other cell.', 'Seeding a breadth-first search.'),
    N(9, 'Starts the queue with this cell.', 'The search spreads over its region from here.', 'Each entry is a [row, column] pair.', 'A stack would work just as well for reachability.', 'Seeding a BFS on a grid.'),
    N(10, 'Assumes no way out has been found yet.', 'It flips to true at the first border cell reached.', 'A boolean flag set to false.', 'Nothing simpler.', 'Search-with-early-exit flags.'),
    N(11, 'Keeps searching while cells wait and no way out is known.', 'One border cell is enough proof, so the search stops early.', 'Both conditions are checked before each round.', 'Running the search to the end gives the same answer, more slowly.', 'Early-exit searches.'),
    N(12, 'Takes the oldest waiting cell.', 'Its position and neighbours are checked next.', 'shift removes the front; destructuring names its row and column.', 'Nothing simpler at this size.', 'Taking the next item in a BFS.'),
    N(13, 'Checks whether this cell is on the border.', 'From a border cell one more step walks off the map.', 'Row 0 or the last row, column 0 or the last column.', 'Checking each neighbour for being off the map is an equivalent test.', 'Boundary tests on grids.'),
    N(14, 'Looks at the four cells beside it.', 'Moves go up, down, left and right only.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Nothing simpler.', 'Grid neighbour enumeration.'),
    N(15, 'Keeps neighbours inside the map that are land and not seen in this search.', 'Only land can be walked on, and seen cells are already queued.', 'Bounds first, then land, then the mark.', 'The order of the && tests matters.', 'Grid neighbour tests.'),
    N(16, 'Marks the neighbour seen.', 'So it is queued only once in this search.', 'Sets its mark to true.', 'Nothing simpler.', 'Mark-on-enqueue.'),
    N(17, 'Queues the neighbour.', 'The region may lead to the border through it.', 'push adds it at the back.', 'Nothing simpler.', 'Growing a search frontier.'),
    N(21, 'Counts this cell if its search found no way out.', 'It cannot walk off the map, which is what is being counted.', 'Adds one when escapes is still false.', 'Nothing simpler.', 'Counting by the result of a search.'),
    N(24, 'Returns the number of trapped land cells.', 'Every land cell was tested once.', 'The counter built above.', 'Nothing else to compute.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O((R × C)²)', space: 'O(R × C)', reason: 'Up to R × C land cells each run a BFS that can visit up to R × C cells; each search has its own mark table and queue of up to R × C cells.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let seen = grid.map((row) => row.map(() => false));
    let queue: Array<[number, number]> = [];
    const pic = (cur: [number, number] | null = null) =>
      cellViz(grid, { text: (v) => (v === 1 ? '1' : '·'), tone: (v, r, c) => (v !== 1 ? 'off' : seen[r]?.[c] === true ? 'done' : 'on'), current: cur, waiting: queue });
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    let count = 0;
    t.emit('init', 3, 'No trapped land cell counted yet.', pic(), [['count', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 4, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 5, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1) {
          t.emit('skip', 6, `${cellAt(r, c)} is water: skip it.`, pic([r, c]), [['r', r], ['c', c]]);
          continue;
        }
        t.emit('land', 6, `${cellAt(r, c)} is land: can it walk off the map?`, pic([r, c]), [['r', r], ['c', c]]);
        seen = grid.map((row) => row.map(() => false));
        queue = [];
        t.emit('fresh', 7, `Fresh marks for the search from ${cellAt(r, c)}.`, pic([r, c]), [['seen', 'all false']]);
        (seen[r] ?? [])[c] = true;
        t.emit('mark', 8, `Mark ${cellAt(r, c)} seen.`, pic([r, c]), [['seen[r][c]', true]]);
        queue = [[r, c]];
        t.emit('queue', 9, `The queue starts with ${cellAt(r, c)}.`, pic([r, c]), [['queue', 1]]);
        let escapes = false;
        t.emit('flag', 10, 'No way out found yet.', pic([r, c]), [['escapes', false]]);
        for (;;) {
          const go = queue.length > 0 && !escapes;
          t.emit('loop', 11, escapes ? 'A way out is known: stop this search.' : queue.length > 0 ? `${S(queue.length)} cell(s) wait in the queue.` : 'The queue is empty and no border cell was reached.', pic(), [['queue', queue.length], ['escapes', escapes]]);
          if (!go) break;
          const [y, x] = queue.shift() ?? [0, 0];
          t.emit('dequeue', 12, `Take ${cellAt(y, x)} from the front.`, pic([y, x]), [['y', y], ['x', x]]);
          if (onEdge(y, x, rows, cols)) escapes = true;
          t.emit('border', 13, escapes ? `${cellAt(y, x)} is on the border: one more step leaves the map.` : `${cellAt(y, x)} is not on the border.`, pic([y, x]), [['escapes', escapes]]);
          const hits = ([[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as Array<[number, number]>).filter(([ny, nx]) => ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny]?.[nx] === 1 && seen[ny]?.[nx] !== true);
          t.emit('around', 14, hits.length === 0 ? `No unseen land beside ${cellAt(y, x)}.` : `Unseen land beside ${cellAt(y, x)}: ${hits.map(([a, b]) => cellAt(a, b)).join(', ')}.`, pic([y, x]), [['y', y], ['x', x]]);
          for (const [ny, nx] of hits) {
            t.emit('found', 15, `${cellAt(ny, nx)} is land, inside the map, not seen yet.`, pic([ny, nx]), [['ny', ny], ['nx', nx]]);
            (seen[ny] ?? [])[nx] = true;
            t.emit('mark', 16, `Mark ${cellAt(ny, nx)} seen.`, pic([ny, nx]), [['seen', 'updated']]);
            queue.push([ny, nx]);
            t.emit('enqueue', 17, `Queue ${cellAt(ny, nx)}.`, pic([ny, nx]), [['queue', queue.length]]);
          }
        }
        if (!escapes) count++;
        t.emit('count', 21, escapes ? `${cellAt(r, c)} can reach the border: not trapped.` : `${cellAt(r, c)} cannot reach the border: trapped. count = ${S(count)}.`, pic([r, c]), [['count', count]]);
      }
    }
    seen = grid.map((row) => row.map(() => false));
    queue = [];
    t.emit('return', 24, `${S(count)} trapped land cell(s).`, pic(), [['count', count]]);
    return count;
  },
};

export const numberOfEnclaves: AlgorithmDef<Land, number> = {
  id: 'number-of-enclaves',
  title: 'Number of enclaves',
  source: credit(481, 'Number of enclaves', 384, 'number-of-enclaves'),
  family: 'graph',
  catalogueIds: ['t0481'],
  fields: [{ name: 'grid', label: 'Map', hint: 'One row per line, 1 for land and 0 for water. Up to 5 × 5.', multiline: true }],
  limits: '1–5 rows, 1–5 columns, every row the same width. (The original allows up to 500 × 500.)',
  parse(raw) {
    const g = bitGrid(raw['grid'], 'grid', 5, 5);
    return g.ok ? { ok: true, input: { grid: g.input } } : g;
  },
  optimalName: 'Flood inward from the border, count what is left',
  approaches: [enclBrute],
  listing: `function solve({ grid }) {
  const rows = grid.length, cols = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  const queue = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const edge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      if (edge && grid[r][c] === 1) {
        seen[r][c] = true;
        queue.push([r, c]);
      }
    }
  }
  while (queue.length > 0) {
    const [r, c] = queue.shift();
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] === 1 && !seen[y][x]) {
        seen[y][x] = true;
        queue.push([y, x]);
      }
    }
  }
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1 && !seen[r][c]) count++;
    }
  }
  return count;
}`,
  syntaxLines: [11, 12, 13, 20, 21, 22, 27, 28, 30],
  notes: [
    enclFn,
    enclSize,
    N(3, 'Makes one "reached from the border" mark per cell, all false.', 'At the end, land that is still unmarked is exactly the trapped land.', 'A table of false values the same shape as the map.', 'Overwriting the map (1 → 0) saves the table but changes the input.', 'Visited tables in grid searches.'),
    N(4, 'Starts an empty queue for a search with many starting cells.', 'Every border land cell is a start, all at once.', 'An array used as a queue of [row, column] pairs.', 'One search per border cell would repeat work; one shared queue does it in one pass.', 'Multi-source BFS: fire spread, rotting fruit, distance to nearest exit.'),
    N(5, 'Walks the rows to find the border land.', 'Every border cell must be checked.', 'Together with the next line, a scan of every cell.', 'Looping over only the four edges is faster but longer to write; at this size the full scan is clearer.', 'Seeding a multi-source search.'),
    N(6, 'Walks the columns of that row.', 'Together with the row loop this reaches every cell.', 'rows × cols cells.', 'Nothing simpler.', 'Inner loop of a grid scan.'),
    N(7, 'Works out whether this cell is on the border.', 'Land on the border can walk straight off the map.', 'First row, first column, last row or last column.', 'Nothing simpler.', 'Boundary tests on grids.'),
    N(8, 'Keeps border cells that are land.', 'Water on the border is no way out for anyone.', 'Both tests must hold.', 'Nothing simpler.', 'Filtering start points.'),
    N(9, 'Marks the border land cell reached.', 'It can obviously walk off, and must not be queued twice.', 'Sets its mark to true.', 'Mark-on-enqueue, like every other cell.', 'Seeding a breadth-first search.'),
    N(10, 'Queues it as a starting point.', 'Land joined to it can walk off through it.', 'push adds it at the back.', 'Nothing simpler.', 'Seeding a multi-source BFS.'),
    N(14, 'Repeats while reached cells wait to spread.', 'An empty queue means every land cell with a way out is marked.', 'Checked before each round.', 'Nothing simpler.', 'The main loop of a BFS.'),
    N(15, 'Takes the oldest waiting cell.', 'Its neighbours can reach the border through it.', 'shift removes the front; destructuring names its row and column.', 'A head index avoids shift\'s cost on big maps.', 'Taking the next item in a BFS.'),
    N(16, 'Looks at the four cells beside it.', 'Moves go up, down, left and right only.', 'Builds the four neighbour coordinates: down, up, right, left.', 'Nothing simpler.', 'Grid neighbour enumeration.'),
    N(17, 'Keeps neighbours inside the map that are land and not reached yet.', 'Those are land cells with a way out that were not known before.', 'Bounds first, then land, then the mark.', 'The order of the && tests matters.', 'Grid neighbour tests.'),
    N(18, 'Marks the neighbour reached.', 'It can walk to the border, so it is not trapped.', 'Sets its mark to true.', 'Nothing simpler.', 'Mark-on-enqueue.'),
    N(19, 'Queues it so its own neighbours are reached too.', 'The way out may continue through it.', 'push adds it at the back.', 'Nothing simpler.', 'Growing a search frontier.'),
    N(23, 'Starts the count of trapped land at zero.', 'Everything reachable from the border is marked now.', 'A plain counter.', 'Nothing simpler.', 'Counting what a search left behind.'),
    N(24, 'Walks the rows once more.', 'Every cell must be checked for being trapped.', 'Same row-major order.', 'Nothing simpler.', 'Visiting every cell of a grid.'),
    N(25, 'Walks the columns of that row.', 'Together with the row loop this reaches every cell.', 'rows × cols checks.', 'Nothing simpler.', 'Inner loop of a grid scan.'),
    N(26, 'Counts land that the border flood never reached.', 'Such land has no path to the border: it is an enclave cell.', 'Land and unmarked: add one.', 'Nothing simpler.', 'Counting the complement of a search.'),
    N(29, 'Returns the number of trapped land cells.', 'Every land cell was either reached from the border or counted.', 'The counter built above.', 'Nothing else to compute.', 'Ending a counting routine.'),
  ],
  complexity: { time: 'O(R × C)', space: 'O(R × C)', reason: 'The scans read each cell a constant number of times, and each land cell enters the queue at most once and checks four neighbours; the marks and the queue are the size of the map.' },
  run({ grid }, t) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const seen = grid.map((row) => row.map(() => false));
    const queue: Array<[number, number]> = [];
    const pic = (cur: [number, number] | null = null) =>
      cellViz(grid, { text: (v) => (v === 1 ? '1' : '·'), tone: (v, r, c) => (v !== 1 ? 'off' : seen[r]?.[c] === true ? 'done' : 'on'), current: cur, waiting: queue });
    t.emit('size', 2, `The map is ${S(rows)} × ${S(cols)}.`, pic(), [['rows', rows], ['cols', cols]]);
    t.emit('marks', 3, 'No land is known to reach the border yet.', pic(), [['seen', 'all false']]);
    t.emit('queue', 4, 'The queue starts empty; border land will fill it.', pic(), [['queue', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 5, `Look for border land in row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 6, `Walk the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const edge = onEdge(r, c, rows, cols);
        t.emit('edge', 7, edge ? `${cellAt(r, c)} is on the border.` : `${cellAt(r, c)} is inside, not on the border.`, pic([r, c]), [['edge', edge]]);
        const land = grid[r]?.[c] === 1;
        t.emit('test', 8, edge && land ? `${cellAt(r, c)} is border land: a starting point.` : edge ? `${cellAt(r, c)} is border water: no start here.` : `${cellAt(r, c)} is not a starting point.`, pic([r, c]), [['land', land]]);
        if (edge && land) {
          (seen[r] ?? [])[c] = true;
          t.emit('mark', 9, `Mark ${cellAt(r, c)} as reaching the border.`, pic([r, c]), [['seen[r][c]', true]]);
          queue.push([r, c]);
          t.emit('enqueue', 10, `Queue ${cellAt(r, c)}.`, pic([r, c]), [['queue', queue.length]]);
        }
      }
    }
    for (;;) {
      t.emit('loop', 14, queue.length > 0 ? `${S(queue.length)} cell(s) wait to spread inward.` : 'The queue is empty: all land with a way out is marked.', pic(), [['queue', queue.length]]);
      if (queue.length === 0) break;
      const [r, c] = queue.shift() ?? [0, 0];
      t.emit('dequeue', 15, `Take ${cellAt(r, c)} from the front.`, pic([r, c]), [['r', r], ['c', c]]);
      const hits = ([[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Array<[number, number]>).filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols && grid[y]?.[x] === 1 && seen[y]?.[x] !== true);
      t.emit('around', 16, hits.length === 0 ? `No unmarked land beside ${cellAt(r, c)}.` : `Unmarked land beside ${cellAt(r, c)}: ${hits.map(([a, b]) => cellAt(a, b)).join(', ')}.`, pic([r, c]), [['r', r], ['c', c]]);
      for (const [y, x] of hits) {
        t.emit('found', 17, `${cellAt(y, x)} is land joined to the border through ${cellAt(r, c)}.`, pic([y, x]), [['y', y], ['x', x]]);
        (seen[y] ?? [])[x] = true;
        t.emit('mark', 18, `Mark ${cellAt(y, x)}: it is not trapped.`, pic([y, x]), [['seen[y][x]', true]]);
        queue.push([y, x]);
        t.emit('enqueue', 19, `Queue ${cellAt(y, x)}.`, pic([y, x]), [['queue', queue.length]]);
      }
    }
    let count = 0;
    t.emit('init', 23, 'Now count the land the border flood never reached.', pic(), [['count', 0]]);
    for (let r = 0; r < rows; r++) {
      t.emit('row', 24, `Count in row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('cols', 25, `Check the ${S(cols)} cell(s) of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < cols; c++) {
        const land = grid[r]?.[c] === 1;
        const trapped = land && seen[r]?.[c] !== true;
        if (trapped) count++;
        t.emit('check', 26, !land ? `${cellAt(r, c)} is water.` : trapped ? `${cellAt(r, c)} is land the flood never reached: trapped. count = ${S(count)}.` : `${cellAt(r, c)} was reached from the border.`, pic([r, c]), [['count', count]]);
      }
    }
    t.emit('return', 29, `${S(count)} trapped land cell(s).`, pic(), [['count', count]]);
    return count;
  },
  oracle({ grid }) {
    // Label each land region with a recursive search; add its size if no cell of it is on the border.
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const done = new Set<number>();
    let total = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r]?.[c] !== 1 || done.has(r * cols + c)) continue;
        let size = 0;
        let open = false;
        const go = (y: number, x: number): void => {
          if (y < 0 || x < 0 || y >= rows || x >= cols || grid[y]?.[x] !== 1 || done.has(y * cols + x)) return;
          done.add(y * cols + x);
          size++;
          if (y === 0 || x === 0 || y === rows - 1 || x === cols - 1) open = true;
          go(y + 1, x);
          go(y - 1, x);
          go(y, x + 1);
          go(y, x - 1);
        };
        go(r, c);
        if (!open) total += size;
      }
    }
    return total;
  },
  format: (o) => String(o),
  teaching: {
    statement: 'A map is a grid of land (1) and water (0). From a land cell you may step up, down, left or right onto land, and from any land cell on the edge of the map you may step off it. Count the land cells from which you can never step off the map.',
    inputFormat: 'A grid of 0s and 1s, one row per line.',
    outputFormat: 'One whole number: how many land cells are trapped.',
    intuition: 'Turn the question around. Instead of asking every cell "can you get out?", start at the exits: every land cell on the border can get out, and so can every land cell joined to one. Flood inward from all border land at once; whatever land is left unflooded is trapped.',
    bruteForce: 'For each land cell, run its own BFS with fresh marks and stop when it reaches a border cell; count the cells whose search never does. Correct, but every cell in a region repeats the same search: O((R × C)²).',
    optimal: 'Put every border land cell in one queue (a multi-source BFS) and flood inward, marking land as you go. Then count land cells that are still unmarked. Each cell is handled a constant number of times: O(R × C).',
    edgeCases: ['A map with one row or one column: every cell is on the border, so the answer is 0.', 'All water: the answer is 0.', 'An interior island touching the border only at a corner is still trapped.', 'Inner land joined to the border by a winding path is not trapped.'],
    mistakes: ['Counting trapped islands instead of trapped land cells.', 'Treating a diagonal touch with border land as a way out.', 'Starting a separate search from each border cell instead of one search with all of them queued.'],
    hints: ['Which land cells can certainly walk off the map?', 'If a cell can walk off, what about its land neighbours?', 'Can one search start from many cells at once?'],
    interview: 'Name the trick, "flood from the boundary", and the tool, multi-source BFS. It is the same pattern as surrounded regions and as rotting oranges, so mention that family and give O(R × C) time and space.',
  },
  examples: [
    { name: 'Two trapped groups', raw: { grid: '0 0 0 0 0\n0 1 1 0 0\n0 0 1 0 1\n0 1 0 0 1\n0 0 0 1 0' }, why: 'Cells (1,1), (1,2), (2,2) and (3,1) are trapped: 4. The land on the right and bottom edges is not.' },
    { name: 'All on the border', raw: { grid: '1 1\n1 1' }, why: 'Every cell is a border cell, so nothing is trapped.' },
    { name: 'Single water cell', raw: { grid: '0' }, why: 'The smallest map, and no land at all.' },
    { name: 'A way out through a ring', raw: { grid: '1 1 1 1\n1 0 0 1\n1 0 1 1\n1 1 1 1' }, why: 'The inner cell (2, 2) reaches the border through (2, 3), so the answer is 0.' },
  ],
  generate: (rand) => ({ grid: randomGrid(rand, { maxR: 5, maxC: 5, values: [0, 1], weights: [rand() < 0.5 ? 1 : 2, 2] }) }),
};
