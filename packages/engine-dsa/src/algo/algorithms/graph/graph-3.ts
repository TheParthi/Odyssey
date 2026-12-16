import { err, intValue } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { credit, edgePairs, edgeText, graphInput, graphViz, N, randInt, type Edge, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's directed-graph problems (positions 391–396): topological sort, cycles in a
 * directed graph, eventual safe states, the two course schedules and the alien dictionary.
 *
 * **One order, on purpose.** A directed acyclic graph usually has many valid topological orders,
 * and the originals accept any of them. Here every approach and every oracle follows one fixed
 * rule instead: *whenever several nodes are ready, take the smallest*. That gives the
 * lexicographically smallest valid order, which is unique. The `heap-1` precedent (a `format`
 * that prints a validity check instead of the answer) cannot be used here, because `format` sees
 * only the output, and whether an order is valid depends on the edges, which it cannot see. A
 * fixed rule also lets a learner predict the answer by hand and compare it step by step.
 */

const S = String;
const list = (xs: ReadonlyArray<number>) => (xs.length === 0 ? 'nothing' : xs.join(', '));
const arr = (xs: ReadonlyArray<number | string>) => `[${xs.join(',')}]`;

/** The existing graph picture, always drawn with arrows. */
function dv(n: number, edges: ReadonlyArray<Edge>, more: Parameters<typeof graphViz>[2] = {}): Viz {
  return graphViz(n, edges, { ...more, directed: true });
}

/** A directed cycle as a node list (first node repeated at the end), or null when there is none. */
function findCycle(n: number, edges: ReadonlyArray<Edge>): number[] | null {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) out[u]?.push(v);
  const state = new Array<number>(n).fill(0);
  const path: number[] = [];
  const go = (u: number): number[] | null => {
    state[u] = 1;
    path.push(u);
    for (const v of out[u] ?? []) {
      if (state[v] === 1) return [...path.slice(path.indexOf(v)), v];
      if (state[v] === 0) {
        const c = go(v);
        if (c) return c;
      }
    }
    path.pop();
    state[u] = 2;
    return null;
  };
  for (let s = 0; s < n; s++) {
    if (state[s] === 0) {
      const c = go(s);
      if (c) return c;
    }
  }
  return null;
}

/**
 * The first permutation of 0..n−1, in dictionary order, that `ok` accepts, or null. `ok` is also
 * asked about every partial permutation (`full` false) and may reject one that can no longer
 * succeed, which prunes the search; at full length it makes the real check. With n ≤ 8 there are
 * at most 40 320 candidates: a plain search over orders, obviously right, which an oracle needs.
 */
function firstPermutation(n: number, ok: (perm: ReadonlyArray<number>, full: boolean) => boolean): number[] | null {
  const perm: number[] = [];
  const used = new Array<boolean>(n).fill(false);
  const go = (): boolean => {
    if (perm.length === n) return ok(perm, true);
    for (let x = 0; x < n; x++) {
      if (used[x]) continue;
      used[x] = true;
      perm.push(x);
      if (ok(perm, false) && go()) return true;
      perm.pop();
      used[x] = false;
    }
    return false;
  };
  return go() ? [...perm] : null;
}

/** The smallest order (in dictionary order) that puts u before v for every edge [u, v], or null. */
function smallestOrder(n: number, edges: ReadonlyArray<Edge>): number[] | null {
  if (findCycle(n, edges)) return null;
  return firstPermutation(n, (perm, full) => {
    const at = new Array<number>(n).fill(-1);
    perm.forEach((x, i) => (at[x] = i));
    // A partial order fails once some placed node has a predecessor that is not placed before it.
    if (!full) return edges.every(([u, v]) => (at[v] ?? -1) < 0 || ((at[u] ?? -1) >= 0 && (at[u] ?? 0) < (at[v] ?? 0)));
    return edges.every(([u, v]) => (at[u] ?? 0) < (at[v] ?? 0));
  });
}

/**
 * A random directed graph as raw text: nodes get a hidden rank and every edge points from a lower
 * rank to a higher one (so it has no cycle); then, with chance `backChance`, one or two edges
 * point backwards, which may close a cycle.
 */
function randomDigraph(rand: () => number, opts: { minN?: number | undefined; maxN: number; maxEdges: number; backChance: number }): { n: string; edges: string } {
  const n = randInt(rand, opts.minN ?? 1, opts.maxN);
  const rank = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = rank[i] ?? 0;
    rank[i] = rank[j] ?? 0;
    rank[j] = a;
  }
  const p = 0.15 + rand() * 0.4;
  const fwd: Edge[] = [];
  const back: Edge[] = [];
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      if ((rank[u] ?? 0) < (rank[v] ?? 0)) {
        if (rand() < p) fwd.push([u, v]);
      } else back.push([u, v]);
    }
  }
  const pairs = [...fwd];
  if (rand() < opts.backChance && back.length > 0) {
    const k = rand() < 0.5 ? 1 : 2;
    for (let i = 0; i < k && back.length > 0; i++) pairs.push(back.splice(randInt(rand, 0, back.length - 1), 1)[0] as Edge);
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = pairs[i] as Edge;
    pairs[i] = pairs[j] as Edge;
    pairs[j] = a;
  }
  return { n: S(n), edges: edgeText(pairs.slice(0, opts.maxEdges)) };
}

// ───────────────────────────── 391 Topological sort (Kahn's algorithm) ─────────────────────────────

const dagBase = graphInput({ maxN: 8, maxEdges: 12, directed: true });
const dagInput = {
  ...dagBase,
  limits: `${dagBase.limits} The graph must have no directed cycle, as in the original.`,
  parse(raw: Readonly<Record<string, string>>): Parsed<GraphIn> {
    const p = dagBase.parse(raw);
    if (!p.ok) return p;
    const c = findCycle(p.input.n, p.input.edges);
    if (c) return err('edges', `These edges form a cycle (${c.join(' → ')}); a topological order exists only when there is none.`);
    return p;
  },
};

const topoFn = N(1, 'Declares solve, which returns the nodes in topological order.', 'The playground and the tests call solve with the node count and the directed edge list.', 'Destructuring names n (the node count) and edges (the [u, v] pairs, meaning u must come before v).', 'Returning an array of node numbers is the natural shape for an order.', 'Any routine that orders tasks, build steps or modules by their dependencies.');

const topoBrute: Approach<GraphIn, number[]> = {
  key: 'brute',
  name: 'Each round, scan every edge for the nodes still blocked',
  idea: 'Build the order one node per round. In each round, scan the whole edge list to find which nodes still have an arrow coming in from a node not yet placed; the smallest node that is neither placed nor blocked goes next. Every round rescans all E edges, so the cost is O(V × (V + E)).',
  listing: `function solve({ n, edges }) {
  const placed = new Array(n).fill(false);
  const order = [];
  while (order.length < n) {
    const blocked = new Array(n).fill(false);
    for (const [a, b] of edges) {
      if (!placed[a]) blocked[b] = true;
    }
    let u = 0;
    while (placed[u] || blocked[u]) u++;
    placed[u] = true;
    order.push(u);
  }
  return order;
}`,
  syntaxLines: [8, 13, 15],
  notes: [
    topoFn,
    N(2, 'Makes one "placed" flag per node, all false.', 'A node is placed once it has been written into the order; placed nodes stop blocking others.', 'new Array(n).fill(false) gives n false flags indexed by node number.', 'A Set of placed nodes works too; an array is simpler for nodes 0 to n − 1.', 'Tracking which jobs of a plan are already scheduled.'),
    N(3, 'Starts the order empty.', 'Nodes are appended one per round, earliest first.', 'An array literal that grows to n entries.', 'Writing into a fixed slot per round would need a position counter as well.', 'Building any ordered schedule step by step.'),
    N(4, 'Runs one round per node until every node is placed.', 'Each round places exactly one node, so n rounds finish the order.', 'The condition compares the order length with n before every round.', 'A for loop from 0 to n − 1 would do the same; the while states the goal directly.', 'Repeating a selection step until a schedule is complete.'),
    N(5, 'Makes fresh "blocked" flags for this round.', 'Which nodes are blocked changes as nodes get placed, so it is worked out again every round.', 'A new array of n false flags, rebuilt each round: the repeated cost of this approach.', 'Keeping a running count of blocking arrows (the in-degree, in Kahn\'s algorithm) avoids the rescan.', 'Recomputing a status from scratch because no running total is kept.'),
    N(6, 'Scans every edge a → b.', 'Any arrow into a node can block it, and nothing says which arrows matter.', 'Destructuring names the tail a and the head b of each arrow.', 'This full scan in every round is where the extra time goes.', 'Linear scans over an unindexed list of dependencies.'),
    N(7, 'Blocks b when its arrow comes from a node not yet placed.', 'b must come after a, so b cannot go next while a is still waiting.', 'Arrows from placed nodes are already satisfied and are ignored.', 'Deleting satisfied arrows from the list would also work but changes the input.', 'Checking whether every prerequisite of a job has been met.'),
    N(9, 'Starts the search for the next node at node 0.', 'The fixed rule is "smallest free node first", so the scan goes upwards from 0.', 'A plain counter that the next line moves forward.', 'Any free node would give a valid order; the smallest makes the answer unique and checkable.', 'Picking the first eligible item by a fixed priority.'),
    N(10, 'Skips nodes that are already placed or still blocked.', 'Neither kind may go next; the first node that is neither is the answer for this round.', 'u++ moves on until both flags are false; a graph with no cycle always has such a node.', 'Collecting all free nodes and taking the minimum gives the same node.', 'Finding the first item that passes two tests.'),
    N(11, 'Marks the chosen node as placed.', 'From now on its outgoing arrows no longer block anything.', 'Sets placed[u] to true.', 'Removing its edges from a copied list would have the same effect, at more cost.', 'Marking a job done so the jobs after it can start.'),
    N(12, 'Appends the chosen node to the order.', 'Everything it depends on is already earlier in the list.', 'push adds it at the end.', 'Building the order backwards and reversing would only matter for a finish-time method like DFS.', 'Writing out a schedule in the order it will run.'),
    N(14, 'Returns the finished order.', 'All n nodes are placed, each after every node with an arrow into it.', 'The array built round by round.', 'Returning the placed positions instead would answer a different question.', 'Handing back a computed plan.'),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V)', reason: 'There are V rounds; each one builds V fresh flags, scans all E edges and walks up to V nodes. Only flag arrays and the order are stored.' },
  run({ n, edges }, t) {
    const placed = new Array<boolean>(n).fill(false);
    const order: number[] = [];
    let blocked = new Array<boolean>(n).fill(false);
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pos = () => Array.from({ length: n }, (_, i) => (placed[i] ? order.indexOf(i) + 1 : null));
    const pic = () => dv(n, edges, { current: cur, settled: order, frontier: blocked.flatMap((b, i) => (b ? [i] : [])), frontierLabel: 'Blocked this round', dist: pos(), edge });
    t.emit('init', 2, `No node is placed yet: ${S(n)} false flag(s).`, pic(), [['placed', placed.map((f) => (f ? 'T' : 'F')).join('')]]);
    t.emit('init', 3, 'The order starts empty.', pic(), [['order', '[]']]);
    for (;;) {
      cur = null;
      edge = null;
      t.emit('loop', 4, order.length < n ? `${S(order.length)} of ${S(n)} node(s) placed: start another round.` : `All ${S(n)} node(s) are placed.`, pic(), [['order', arr(order)]]);
      if (order.length >= n) break;
      blocked = new Array<boolean>(n).fill(false);
      t.emit('fresh', 5, 'Fresh blocked flags for this round: nothing is blocked yet.', pic(), [['blocked', 'all false']]);
      for (const [a, b] of edges) {
        edge = [a, b];
        t.emit('edge', 6, `Edge ${S(a)} → ${S(b)}.`, pic(), [['a', a], ['b', b]]);
        if (!placed[a]) blocked[b] = true;
        t.emit('check', 7, placed[a] ? `Node ${S(a)} is already placed, so this arrow no longer blocks ${S(b)}.` : `Node ${S(a)} is not placed yet, so node ${S(b)} is blocked this round.`, pic(), [['blocked[b]', blocked[b] === true]]);
      }
      edge = null;
      let u = 0;
      cur = u;
      t.emit('start', 9, 'Look for the smallest free node, starting at node 0.', pic(), [['u', 0]]);
      for (;;) {
        const skip = placed[u] === true || blocked[u] === true;
        t.emit('scan', 10, skip ? `Node ${S(u)} is ${placed[u] ? 'already placed' : 'still blocked'}: try the next node.` : `Node ${S(u)} is neither placed nor blocked: it goes next.`, pic(), [['u', u]]);
        if (!skip) break;
        u++;
        cur = u;
      }
      placed[u] = true;
      t.emit('place', 11, `Mark node ${S(u)} as placed.`, pic(), [['placed[u]', true]]);
      order.push(u);
      t.emit('push', 12, `Node ${S(u)} is number ${S(order.length)} in the order.`, pic(), [['order', arr(order)]]);
    }
    t.emit('return', 14, `The order is ${list(order)}.`, pic(), [['order', arr(order)]]);
    return order;
  },
};

export const topoSort: AlgorithmDef<GraphIn, number[]> = {
  id: 'topo-sort',
  title: "Topological sort (Kahn's algorithm)",
  source: credit(201, "Topological sort or Kahn's algorithm", 391, 'topological-sort-or-kahns-algorithm'),
  family: 'graph',
  catalogueIds: ['t0201'],
  ...dagInput,
  optimalName: "Kahn's algorithm: in-degrees and a ready list, smallest ready node first",
  approaches: [topoBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [u, v] of edges) {
    adj[u].push(v);
    indeg[v]++;
  }
  const ready = [];
  for (let u = 0; u < n; u++) {
    if (indeg[u] === 0) ready.push(u);
  }
  const order = [];
  while (ready.length > 0) {
    const u = Math.min(...ready);
    ready.splice(ready.indexOf(u), 1);
    order.push(u);
    for (const v of adj[u]) {
      indeg[v]--;
      if (indeg[v] === 0) ready.push(v);
    }
  }
  return order;
}`,
  syntaxLines: [7, 11, 20, 21, 23],
  notes: [
    topoFn,
    N(2, 'Creates one empty list of outgoing neighbours per node.', 'Kahn\'s algorithm needs, for each placed node, the nodes its arrows point to.', 'Array.from with a function makes n separate arrays; fill([]) would share one array n times.', 'Scanning the edge list for each node instead is the brute force\'s cost.', 'Turning a dependency list into something that can be walked quickly.'),
    N(3, 'Creates an in-degree counter per node, all zero.', 'A node\'s in-degree is how many arrows still point into it: how many things must come before it.', 'new Array(n).fill(0), one count per node.', 'Recounting arrows every round (the brute force) costs O(E) per round instead of O(1) per arrow.', 'Counting unmet prerequisites per task in a build system or a course plan.'),
    N(4, 'Walks the edges in the order they were typed.', 'Every arrow adds one neighbour and one in-degree.', 'Destructuring names the tail u and the head v.', 'Keeping typed order means neighbours are visited in that order later.', 'Loading a dependency graph from a list of pairs.'),
    N(5, 'Records v as a node that u points to.', 'When u is placed, v loses one blocker.', 'push appends to u\'s list only: the graph is directed.', 'Adding u to v\'s list as well would treat the arrow as a two-way edge, which is wrong here.', 'Building directed adjacency lists.'),
    N(6, 'Adds one to v\'s in-degree.', 'One more node must come before v.', 'The ++ operator on the counter for v.', 'Storing the list of blockers instead would cost more and is not needed.', 'Counting incoming links, citations or prerequisites.'),
    N(8, 'Starts the ready list empty.', 'It will hold every node whose in-degree is zero: nothing left must come before it.', 'An array used as a set of candidates.', 'A min-heap here would make the smallest-first pick O(log V); with 8 nodes a plain array is clearer.', 'The pool of jobs that can start right now.'),
    N(9, 'Looks at every node once.', 'Nodes with no arrows in at all can go first.', 'u runs from 0 to n − 1, so the ready list starts in ascending order.', 'Checking inside the main loop would be messier; finding the starters first is the standard shape.', 'Finding the starting points of a dependency graph.'),
    N(10, 'Adds the node to the ready list if nothing points into it.', 'An in-degree of zero means every prerequisite is met (there are none).', 'Compares the counter with 0 and pushes the node.', 'A node that is not ready now will be added later, when its last blocker is placed.', 'Seeding a work queue with independent jobs.'),
    N(12, 'Starts the order empty.', 'Nodes are appended as they are taken from the ready list.', 'An array literal that grows to n entries.', 'Same choice as any list being built in order.', 'Writing out a schedule as it is decided.'),
    N(13, 'Repeats while some node is ready.', 'In a graph with no cycle the ready list empties only after every node is placed.', 'The length is checked before each round.', 'If the list empties early, the leftover nodes sit on a cycle; Course Schedule uses exactly that test.', 'The main loop of Kahn\'s algorithm.'),
    N(14, 'Picks the smallest ready node.', 'Any ready node gives a valid order; always taking the smallest makes the answer unique and checkable.', 'Math.min over the spread list finds the smallest value.', 'A plain queue (take the oldest) is the textbook form and is O(V + E); it may give a different valid order.', 'Choosing the next job by a fixed priority when several may start.'),
    N(15, 'Removes the picked node from the ready list.', 'It must not be picked twice.', 'indexOf finds its slot and splice removes that one element.', 'A heap would remove the minimum and keep order in O(log V).', 'Taking one item out of a candidate pool.'),
    N(16, 'Appends the picked node to the order.', 'Everything with an arrow into it has already been placed.', 'push adds it at the end.', 'This is the moment the node is final; nothing later can move it.', 'Committing the next step of a plan.'),
    N(17, 'Walks the nodes that the picked node points to.', 'Each of them has one blocker fewer now.', 'for...of over adj[u] in edge order.', 'Scanning every edge here instead would cost O(E) per pick.', 'Notifying the jobs that were waiting on a finished one.'),
    N(18, 'Takes one off that neighbour\'s in-degree.', 'Its arrow from u is now satisfied.', 'The -- operator on its counter.', 'Deleting the edge itself is not needed; the count says everything.', 'Ticking off a met prerequisite.'),
    N(19, 'Adds the neighbour to the ready list once its in-degree reaches zero.', 'At that moment every node it depends on is placed, so it may go next.', 'Compares the counter with 0 and pushes the node.', 'Checking for zero right after the decrement means each node is added exactly once.', 'Releasing a job when its last dependency finishes.'),
    N(22, 'Returns the order.', 'Every node has been placed after all the nodes pointing into it.', 'The array built by the loop.', 'For a graph with a cycle it would be shorter than n; this problem promises no cycle.', 'Handing back a build order or a course plan.'),
  ],
  complexity: { time: 'O(V² + E)', space: 'O(V + E)', reason: 'Building the lists and in-degrees reads each edge once, and each edge is decremented once. Each of the V picks scans the ready list (up to V) for the smallest; a min-heap makes that O((V + E) log V), and a plain queue (any valid order) makes the whole thing O(V + E).' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    const indeg = new Array<number>(n).fill(0);
    const ready: number[] = [];
    const order: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => dv(n, edges, { current: cur, settled: order, frontier: ready, frontierLabel: 'Ready (in-degree 0)', dist: indeg.map((d, i) => (order.includes(i) ? null : d)), edge });
    const showAdj = () => adj.map((l) => arr(l)).join(' ');
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s), one per node.`, pic(), [['adj', showAdj()]]);
    t.emit('indeg', 3, 'Every in-degree starts at 0 (the numbers on the nodes).', pic(), [['indeg', arr(indeg)]]);
    for (const [u, v] of edges) {
      edge = [u, v];
      t.emit('edge', 4, `Next edge: ${S(u)} → ${S(v)}.`, pic(), [['u', u], ['v', v]]);
      adj[u]?.push(v);
      t.emit('push', 5, `Add ${S(v)} to the list of node ${S(u)}.`, pic(), [['adj', showAdj()]]);
      indeg[v] = (indeg[v] ?? 0) + 1;
      t.emit('indeg', 6, `Node ${S(v)} now has ${S(indeg[v])} arrow(s) coming in.`, pic(), [['indeg', arr(indeg)]]);
    }
    edge = null;
    if (edges.length === 0) t.emit('edge', 4, 'There are no edges: every in-degree stays 0.', pic(), [['indeg', arr(indeg)]]);
    t.emit('init', 8, 'The ready list starts empty.', pic(), [['ready', '[]']]);
    for (let u = 0; u < n; u++) {
      cur = u;
      t.emit('scan', 9, `Check node ${S(u)}.`, pic(), [['u', u]]);
      if (indeg[u] === 0) ready.push(u);
      t.emit('seed', 10, indeg[u] === 0 ? `Nothing points into node ${S(u)}: it is ready.` : `Node ${S(u)} has ${S(indeg[u])} arrow(s) in: not ready yet.`, pic(), [['ready', arr(ready)]]);
    }
    cur = null;
    t.emit('init', 12, 'The order starts empty.', pic(), [['order', '[]']]);
    for (;;) {
      t.emit('loop', 13, ready.length > 0 ? `${S(ready.length)} node(s) ready: ${list(ready)}.` : 'Nothing is ready any more: every node has been placed.', pic(), [['ready', arr(ready)]]);
      if (ready.length === 0) break;
      const u = Math.min(...ready);
      cur = u;
      t.emit('pick', 14, ready.length > 1 ? `Several nodes are ready; the smallest is ${S(u)}.` : `Only node ${S(u)} is ready, so it is picked.`, pic(), [['u', u]]);
      ready.splice(ready.indexOf(u), 1);
      t.emit('remove', 15, `Take node ${S(u)} out of the ready list.`, pic(), [['ready', arr(ready)]]);
      order.push(u);
      t.emit('place', 16, `Node ${S(u)} is number ${S(order.length)} in the order.`, pic(), [['order', arr(order)]]);
      for (const v of adj[u] ?? []) {
        edge = [u, v];
        t.emit('neighbour', 17, `Node ${S(u)} points to node ${S(v)}.`, pic(), [['v', v]]);
        indeg[v] = (indeg[v] ?? 0) - 1;
        t.emit('indeg', 18, `Node ${S(v)} has ${S(indeg[v])} unmet arrow(s) left.`, pic(), [['indeg[v]', indeg[v]]]);
        if (indeg[v] === 0) ready.push(v);
        t.emit('release', 19, indeg[v] === 0 ? `Node ${S(v)} has nothing left before it: it joins the ready list.` : `Node ${S(v)} still waits for ${S(indeg[v])} node(s).`, pic(), [['ready', arr(ready)]]);
      }
      edge = null;
    }
    cur = null;
    t.emit('return', 22, `The order is ${list(order)}.`, pic(), [['order', arr(order)]]);
    return order;
  },
  oracle: ({ n, edges }) => smallestOrder(n, edges) ?? [],
  format: (o) => o.join(' '),
  teaching: {
    statement: 'A directed graph with no cycles has n nodes numbered 0 to n − 1; an edge u-v means u must come before v. List all the nodes in an order that respects every edge. Many orders can be valid; Odyssey asks for one fixed choice: whenever several nodes could go next, the smallest goes first.',
    inputFormat: 'n (1 to 8), then the directed edges as pairs like 4-2, 2-1 (from-to). No self-loops, repeats or cycles.',
    outputFormat: 'The n node numbers in order, separated by spaces. (The original accepts any valid order and checks it; Odyssey prints the smallest-first one so every approach can be compared exactly.)',
    intuition: 'Think of getting dressed: socks before shoes, shirt before tie. Anything with nothing left before it can go now. Count, for each node, how many arrows still point into it; a node whose count reaches zero is free to go, and placing it frees the nodes it points to.',
    bruteForce: 'Place one node per round. Each round, rescan every edge to see which nodes still have an arrow from an unplaced node, then take the smallest node that is free. V rounds of O(V + E) work: O(V × (V + E)).',
    optimal: "Kahn's algorithm: count in-degrees once, put every in-degree-0 node in a ready list, then repeatedly take one out, append it, and decrement its neighbours, adding any that reach zero. Each edge is handled once. With a plain queue it is O(V + E); taking the smallest ready node (Odyssey's rule) costs O(V) per pick here, or O(log V) with a min-heap. A depth-first search also works: append each node when its visit finishes, then reverse the list; it gives a valid order, though usually not the smallest-first one.",
    edgeCases: ['No edges at all: every node is ready at once, so the order is 0, 1, 2, ….', 'A single node: the order is just 0.', 'A node with two incoming arrows becomes ready only after both of its sources are placed.', 'A graph in several pieces: the ready list mixes nodes from all of them.'],
    mistakes: ['Adding a node to the ready list every time its in-degree drops, instead of only when it reaches zero.', 'Storing each edge in both directions as if the graph were undirected.', 'Expecting one exact order when the problem allows several, or comparing against a different tie rule.', 'Running on a graph with a cycle: Kahn\'s algorithm then stops early with fewer than n nodes.'],
    hints: ['Which nodes can safely go first? What do they have in common?', 'After you place a node, which other nodes come one step closer to being free?', 'Can you keep a running count per node instead of rescanning all the edges each round?'],
    interview: "Name Kahn's algorithm, explain in-degrees, and give O(V + E). Mention the DFS alternative (reverse finishing order) and that the length of Kahn's output doubles as a cycle check. Ask whether any valid order is accepted or a specific one, such as the smallest-first order (that needs a min-heap).",
  },
  examples: [
    { name: 'Two ready at once', raw: { n: '6', edges: '4-2, 4-0, 2-1, 0-1, 1-5, 3-5' }, why: 'Nodes 3 and 4 start ready; placing 4 frees both 2 and 0, and the smallest-first rule picks 0. Node 1 waits for two arrows. Answer 3 4 0 2 1 5.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph: the order is just 0.' },
    { name: 'No edges', raw: { n: '4', edges: '' }, why: 'Every node is ready from the start, so the order is simply 0 1 2 3.' },
    { name: 'Backwards chain', raw: { n: '5', edges: '4-3, 3-2, 2-1, 1-0' }, why: 'Only one order is valid, 4 3 2 1 0, and it runs against the node numbers.' },
  ],
  generate: (rand) => randomDigraph(rand, { maxN: 8, maxEdges: 12, backChance: 0 }),
};

// ───────────────────────────── 392 Detect a cycle in a directed graph ─────────────────────────────

const digraphInput = graphInput({ maxN: 8, maxEdges: 12, directed: true });

const cycFn = N(1, 'Declares solve, which answers whether the directed graph contains a cycle.', 'The playground and the tests call solve with the node count and the directed edge list.', 'Destructuring names n (the node count) and edges (the [u, v] arrows from u to v).', 'A plain true or false is the whole answer; returning the cycle itself is a small extension.', 'Any check that a dependency graph can actually be scheduled.');
const dirAdjNotes = (line: number) => [
  N(line, 'Creates one empty list of outgoing neighbours per node.', 'A search needs to know, for each node, where its arrows lead.', 'Array.from with a function makes n separate arrays; fill([]) would share one array n times.', 'Scanning the whole edge list every time a node is expanded would cost O(E) per node.', 'Turning a list of arrows into something a search can walk.'),
  N(line + 1, 'Records every arrow u → v in u\'s list only.', 'The graph is directed: the arrow can be followed from u to v, never back.', 'One for...of over the edges, pushing v onto adj[u] in typed order.', 'Adding u to v\'s list too would invent arrows and report cycles that do not exist.', 'Building directed adjacency lists for dependencies, links or calls.'),
];

const cycBrute: Approach<GraphIn, boolean> = {
  key: 'brute',
  name: 'From every node, search for a way back to itself',
  idea: 'A node lies on a cycle exactly when some path leads from it back to itself. So start a fresh search from every node s, following arrows, and stop with true the moment s itself is reached again. Each search can cost O(V + E), and there are V of them: O(V × (V + E)).',
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  for (let s = 0; s < n; s++) {
    const seen = new Array(n).fill(false);
    const stack = [...adj[s]];
    while (stack.length > 0) {
      const u = stack.pop();
      if (u === s) return true;
      if (seen[u]) continue;
      seen[u] = true;
      stack.push(...adj[u]);
    }
  }
  return false;
}`,
  syntaxLines: [13, 14, 16],
  notes: [
    cycFn,
    ...dirAdjNotes(2),
    N(4, 'Tries every node as the start of a possible cycle.', 'A cycle passes through some node, so checking every node cannot miss one.', 's runs from 0 to n − 1.', 'Remembering what earlier searches proved (the optimal approach) avoids repeating work.', 'Asking the same question of every item in turn.'),
    N(5, 'Makes brand-new flags for this search.', 'Each search must start clean, or nodes seen from an earlier start would be skipped wrongly.', 'new Array(n).fill(false) every round: part of the repeated cost.', 'Sharing flags between starts is only safe with the path trick of the optimal approach.', 'Independent searches that must not affect each other.'),
    N(6, 'Puts the nodes s points to on the stack, not s itself.', 'Reaching s again only counts if at least one arrow was followed first.', 'The spread copies adj[s] into a new array used as a stack.', 'Starting with s on the stack would report s at once and call every graph cyclic.', 'Seeding a search that must leave its start before it may return.'),
    N(7, 'Keeps going while some node waits on the stack.', 'An empty stack means every node reachable from s has been looked at.', 'The length is checked before each round.', 'A queue would explore in a different order but reach the same nodes.', 'The main loop of an iterative depth-first search.'),
    N(8, 'Takes the most recently pushed node.', 'Last in, first out keeps the search going deep along one path.', 'pop removes and returns the last element.', 'Recursion does the same with the call stack.', 'Iterative DFS, undo stacks, backtracking.'),
    N(9, 'Reports a cycle if the search has come back to its start.', 'A path s → … → s is a cycle by definition.', 'Compares the popped node with s and returns at once.', 'Finishing the search first would waste work; one cycle is enough.', 'Stopping a search as soon as the answer is known.'),
    N(10, 'Skips a node this search has already expanded.', 'Its arrows are already on the stack; expanding it again would loop forever on a cycle not through s.', 'continue jumps back to the while test.', 'Marking when pushed would also work and keep the stack smaller.', 'Cycle-safe graph walks.'),
    N(11, 'Marks the node as expanded in this search.', 'The next time it is popped it will be skipped.', 'Sets seen[u] to true.', 'Same role as the visited set of any search.', 'Remembering visited nodes during one search.'),
    N(12, 'Pushes every node that u points to.', 'They are reachable from s too, and one of them may be s.', 'push with the spread adds all of adj[u] in one call.', 'Pushing only unseen ones saves space; the check on line 10 handles the rest.', 'Growing a search frontier.'),
    N(15, 'Reports no cycle after every start has failed.', 'No node can reach itself, so the graph has no cycle.', 'Returns false once the outer loop ends.', 'There is no cheaper way to be sure in this approach: every start had to be tried.', 'Answering "none found" after an exhaustive check.'),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V + E)', reason: 'Up to V searches; each one expands every reachable node once and pushes each of its arrows, O(V + E). The lists hold E entries and a stack can hold up to E.' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s), one per node.`, dv(n, edges), []);
    for (const [u, v] of edges) {
      adj[u]?.push(v);
      t.emit('push', 3, `Arrow ${S(u)} → ${S(v)}: add ${S(v)} to the list of node ${S(u)}.`, dv(n, edges, { edge: [u, v] }), [['adj', adj.map((l) => arr(l)).join(' ')]]);
    }
    if (edges.length === 0) t.emit('push', 3, 'There are no arrows, so every list stays empty.', dv(n, edges), []);
    for (let s = 0; s < n; s++) {
      let seen = new Array<boolean>(n).fill(false);
      let stack: number[] = [];
      let cur: number | null = s;
      const pic = () => dv(n, edges, { current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: stack, frontierLabel: `Stack for start ${S(s)} (top last)` });
      t.emit('start', 4, `Can node ${S(s)} get back to itself?`, pic(), [['s', s]]);
      seen = new Array<boolean>(n).fill(false);
      t.emit('fresh', 5, `Fresh flags for the search from ${S(s)}.`, pic(), [['seen', 'all false']]);
      stack = [...(adj[s] ?? [])];
      t.emit('seed', 6, `Push the nodes ${S(s)} points to: ${list(stack)}.`, pic(), [['stack', arr(stack)]]);
      for (;;) {
        t.emit('loop', 7, stack.length > 0 ? `Stack holds ${arr(stack)}.` : `The stack is empty: node ${S(s)} cannot reach itself.`, pic(), [['stack', arr(stack)]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 8, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        t.emit('check', 9, u === s ? `Node ${S(u)} is the start: a path led from ${S(s)} back to itself. Cycle found.` : `Node ${S(u)} is not the start ${S(s)}.`, pic(), [['u === s', u === s]]);
        if (u === s) return true;
        t.emit('seen', 10, seen[u] ? `Node ${S(u)} was already expanded in this search: skip it.` : `Node ${S(u)} is new in this search.`, pic(), [['seen[u]', seen[u] === true]]);
        if (seen[u]) continue;
        seen[u] = true;
        t.emit('mark', 11, `Mark node ${S(u)} expanded.`, pic(), [['seen[u]', true]]);
        stack.push(...(adj[u] ?? []));
        t.emit('push', 12, (adj[u] ?? []).length > 0 ? `Push the nodes ${S(u)} points to: ${list(adj[u] ?? [])}.` : `Node ${S(u)} has no outgoing arrows.`, pic(), [['stack', arr(stack)]]);
      }
    }
    t.emit('return', 15, 'No node can reach itself: the graph has no cycle.', dv(n, edges), [['result', false]]);
    return false;
  },
};

export const cycleDirected: AlgorithmDef<GraphIn, boolean> = {
  id: 'cycle-directed',
  title: 'Detect a cycle in a directed graph',
  source: credit(192, 'Detect a cycle in a directed graph', 392, 'detect-a-cycle-in-a-directed-graph'),
  family: 'graph',
  catalogueIds: ['t0192'],
  ...digraphInput,
  optimalName: 'One depth-first search with a "still on the current path" flag',
  approaches: [cycBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const done = new Array(n).fill(false);
  const onPath = new Array(n).fill(false);
  const dfs = (u) => {
    done[u] = true;
    onPath[u] = true;
    for (const v of adj[u]) {
      if (onPath[v]) return true;
      if (!done[v] && dfs(v)) return true;
    }
    onPath[u] = false;
    return false;
  };
  for (let s = 0; s < n; s++) {
    if (!done[s] && dfs(s)) return true;
  }
  return false;
}`,
  syntaxLines: [12, 15, 18, 20],
  notes: [
    cycFn,
    ...dirAdjNotes(2),
    N(4, 'Makes one "done" flag per node, all false.', 'A node that has been visited once never needs a second visit: what it can reach is already known.', 'new Array(n).fill(false), indexed by node number.', 'Without it every start would search again, which is the brute force.', 'The visited set of any graph search.'),
    N(5, 'Makes one "on the current path" flag per node.', 'Meeting a node that is on the path right now means an arrow points back into the path: a cycle.', 'A second boolean array; true only while the node\'s dfs call is still running.', 'Using done alone is the classic bug: in a directed graph, meeting a finished node is not a cycle.', 'Three-colour DFS (white, grey, black) used by compilers and build tools.'),
    N(6, 'Defines dfs(u), which returns true if a cycle is reachable from u.', 'Recursion keeps exactly the current path on the call stack.', 'An arrow function that calls itself on each unvisited neighbour.', 'An explicit stack works too but needs extra care to know when a node is finished.', 'Recursive searches over dependency graphs.'),
    N(7, 'Marks u as visited for good.', 'No later search will start from u or enter it again.', 'Sets done[u] to true before looking at any neighbour.', 'Marking after the loop would let a cycle call dfs(u) again forever.', 'Every recursive graph walk.'),
    N(8, 'Marks u as part of the current path.', 'While this call runs, any arrow back to u closes a cycle.', 'Sets onPath[u] to true; it is cleared when the call ends.', 'Keeping the path as a list and searching it would cost O(V) per check.', 'Detecting back edges in a depth-first search.'),
    N(9, 'Walks the nodes u points to, in edge order.', 'A cycle through u must leave u along one of these arrows.', 'for...of over adj[u].', 'The order does not change the answer, only which cycle is met first.', 'Expanding a node in a depth-first search.'),
    N(10, 'Reports a cycle if v is on the current path.', 'The path runs v → … → u, and the arrow u → v closes it into a loop.', 'Checks the flag and returns true straight away.', 'Checking done[v] here instead would also fire for finished side branches, a false alarm.', 'Finding a back edge: the signature of a directed cycle.'),
    N(11, 'Visits v if it is new, and passes a found cycle upwards.', 'A finished node cannot lead to a cycle not already found, so only new nodes are explored.', '!done[v] && dfs(v): the call happens only for new nodes, and its true is returned at once.', 'Ignoring the returned value would lose a cycle found deeper down.', 'Propagating a result up through recursive calls.'),
    N(13, 'Takes u off the current path.', 'Every route out of u has been explored without closing a loop; later arrows into u are harmless.', 'Sets onPath[u] back to false; done[u] stays true.', 'Forgetting this line reports cycles in graphs like a diamond, where two paths meet.', 'Backtracking: undoing a choice when leaving it.'),
    N(14, 'Reports that no cycle is reachable from u.', 'All of u\'s arrows were followed without meeting the current path.', 'Returns false to the caller.', 'Caching this result is exactly what the done flag does.', 'Finishing a recursive check with a negative answer.'),
    N(16, 'Tries every node as a starting point.', 'The graph may be in several pieces, and a cycle can sit in any of them.', 's runs from 0 to n − 1.', 'Starting only from node 0 would miss cycles it cannot reach.', 'Covering every component of a graph.'),
    N(17, 'Starts a search from s if it is unvisited, and stops on the first cycle.', 'Visited nodes were fully explored by an earlier search.', 'The same short-circuit pattern as line 11.', 'Kahn\'s algorithm is the other standard test: a cycle exists exactly when fewer than n nodes get placed.', 'Running a search per component.'),
    N(19, 'Reports no cycle.', 'Every node was explored and no arrow ever pointed back into the current path.', 'Returns false after the loop.', 'There is nothing left to check.', 'Answering "none found" after an exhaustive search.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Each node gets one dfs call (the done flag stops repeats) and each arrow is looked at once, from its tail. The lists hold E entries; the flags and the call stack hold up to V.' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    const done = new Array<boolean>(n).fill(false);
    const onPath = new Array<boolean>(n).fill(false);
    const path: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => dv(n, edges, { current: cur, settled: done.flatMap((f, i) => (f && !onPath[i] ? [i] : [])), frontier: path, frontierLabel: 'Current path (on the call stack)', edge });
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s), one per node.`, pic(), []);
    for (const [u, v] of edges) {
      adj[u]?.push(v);
      edge = [u, v];
      t.emit('push', 3, `Arrow ${S(u)} → ${S(v)}: add ${S(v)} to the list of node ${S(u)}.`, pic(), [['adj', adj.map((l) => arr(l)).join(' ')]]);
    }
    edge = null;
    if (edges.length === 0) t.emit('push', 3, 'There are no arrows, so every list stays empty.', pic(), []);
    t.emit('init', 4, 'No node is visited yet.', pic(), [['done', 'all false']]);
    t.emit('init', 5, 'No node is on the current path yet.', pic(), [['onPath', 'all false']]);
    t.emit('define', 6, 'Define dfs(u): mark u, follow its arrows, and watch for an arrow back into the path.', pic(), []);
    const dfs = (u: number): boolean => {
      cur = u;
      edge = null;
      done[u] = true;
      t.emit('mark', 7, `dfs(${S(u)}): node ${S(u)} is visited now.`, pic(), [['u', u]]);
      onPath[u] = true;
      path.push(u);
      t.emit('path', 8, `Node ${S(u)} joins the current path: ${list(path)}.`, pic(), [['path', arr(path)]]);
      for (const v of adj[u] ?? []) {
        cur = u;
        edge = [u, v];
        t.emit('neighbour', 9, `Back in dfs(${S(u)}): arrow ${S(u)} → ${S(v)}.`, pic(), [['v', v]]);
        t.emit('back', 10, onPath[v] ? `Node ${S(v)} is on the current path, so ${S(u)} → ${S(v)} closes a loop. Cycle found.` : `Node ${S(v)} is not on the current path.`, pic(), [['onPath[v]', onPath[v] === true]]);
        if (onPath[v]) return true;
        if (done[v]) {
          t.emit('skip', 11, `Node ${S(v)} was finished earlier and led to no cycle; skip it.`, pic(), [['done[v]', true]]);
          continue;
        }
        t.emit('deeper', 11, `Node ${S(v)} is new: call dfs(${S(v)}).`, pic(), [['done[v]', false]]);
        if (dfs(v)) {
          cur = u;
          edge = [u, v];
          t.emit('up', 11, `dfs(${S(v)}) found a cycle, so dfs(${S(u)}) returns true as well.`, pic(), [['result', true]]);
          return true;
        }
      }
      cur = u;
      edge = null;
      onPath[u] = false;
      path.pop();
      t.emit('leave', 13, `Every arrow out of ${S(u)} is explored: take ${S(u)} off the path.`, pic(), [['path', arr(path)]]);
      t.emit('return', 14, `dfs(${S(u)}) returns false: no cycle is reachable from ${S(u)}.`, pic(), [['result', false]]);
      cur = path[path.length - 1] ?? null;
      return false;
    };
    for (let s = 0; s < n; s++) {
      cur = s;
      edge = null;
      t.emit('start', 16, `Consider starting at node ${S(s)}.`, pic(), [['s', s]]);
      if (done[s]) {
        t.emit('skip', 17, `Node ${S(s)} was already visited by an earlier search.`, pic(), [['done[s]', true]]);
        continue;
      }
      t.emit('call', 17, `Node ${S(s)} is unvisited: call dfs(${S(s)}).`, pic(), [['done[s]', false]]);
      if (dfs(s)) {
        cur = s;
        edge = null;
        t.emit('found', 17, `dfs(${S(s)}) found a cycle: the answer is true.`, pic(), [['result', true]]);
        return true;
      }
    }
    cur = null;
    t.emit('return', 19, 'Every node was explored and no arrow pointed back into the path: no cycle.', pic(), [['result', false]]);
    return false;
  },
  oracle: ({ n, edges }) => {
    // Reachability by Floyd–Warshall: a cycle exists when some node reaches itself.
    const r = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    for (const [u, v] of edges) (r[u] as boolean[])[v] = true;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (r[i]?.[k] && r[k]?.[j]) (r[i] as boolean[])[j] = true;
    return r.some((row, i) => row[i] === true);
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'A directed graph has n nodes numbered 0 to n − 1 and a list of arrows u-v (from u to v). Decide whether you can start at some node, follow arrows, and come back to where you started.',
    inputFormat: 'n (1 to 8), then the arrows as pairs like 0-1, 1-2 (from-to). No self-loops or repeated arrows. The graph may be in several pieces.',
    outputFormat: 'true if the graph has a directed cycle, otherwise false.',
    intuition: 'Walk the graph depth-first and keep track of the path you are on right now. If an arrow points to a node on that path, you have gone round in a loop. If it points to a node you finished earlier, that is just two routes meeting, like the two sides of a diamond, and not a loop.',
    bruteForce: 'For every node s, run a fresh search along the arrows and see whether s itself is ever reached again. V searches of O(V + E): O(V × (V + E)).',
    optimal: 'One depth-first search over all components with two flags per node: done (visited at some point) and onPath (its call is still running). An arrow to an onPath node is a cycle; an arrow to a done node is ignored. O(V + E). Equivalent alternative: Kahn\'s algorithm places fewer than n nodes exactly when there is a cycle.',
    edgeCases: ['A single node with no arrows: false.', 'A diamond 0→1, 0→2, 1→3, 2→3: two paths meet at 3 but there is no cycle.', 'Two nodes pointing at each other form the shortest possible cycle here.', 'The cycle may sit in a piece of the graph that node 0 cannot reach.'],
    mistakes: ['Reusing the undirected test (a visited neighbour that is not the parent means a cycle), which wrongly fires on a diamond.', 'Forgetting to clear onPath when a call returns.', 'Searching only from node 0 and missing other pieces of the graph.', 'Ignoring the result of the recursive call, so a cycle found deep down is lost.'],
    hints: ['When you meet an already visited node, is that always a loop? Try a diamond.', 'What is different about a node that is still on your current path?', 'Kahn\'s algorithm places a node only when nothing points into it any more. What happens to the nodes on a cycle?'],
    interview: 'Explain why the undirected technique fails on directed graphs, then give the three-colour (or onPath) DFS in O(V + E), and mention Kahn\'s count as the BFS alternative. Mention recursion depth on very long chains and the iterative version.',
  },
  examples: [
    { name: 'Loop in a second piece', raw: { n: '6', edges: '0-1, 1-2, 3-4, 4-5, 5-3' }, why: 'The search from 0 finds no loop and backs out; the loop 3 → 4 → 5 → 3 is found from node 3. Answer true.' },
    { name: 'Diamond, no cycle', raw: { n: '4', edges: '0-1, 0-2, 1-3, 2-3' }, why: 'Two routes meet at node 3, which is already finished, not on the path. Answer false.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph: nothing to loop through. Answer false.' },
    { name: 'Two nodes facing each other', raw: { n: '2', edges: '0-1, 1-0' }, why: 'The shortest cycle this input allows. Answer true.' },
  ],
  generate: (rand) => randomDigraph(rand, { maxN: 8, maxEdges: 12, backChance: 0.6 }),
};

// ───────────────────────────── 393 Find eventual safe states ─────────────────────────────

const safeInput = {
  ...digraphInput,
  limits: `${digraphInput.limits} The original also allows a node to point to itself (such a node is never safe); this input leaves self-loops out, and a two-node loop shows the same thing.`,
};
const safeFn = N(1, 'Declares solve, which returns the safe nodes in ascending order.', 'The playground and the tests call solve with the node count and the directed edge list.', 'Destructuring names n (the node count) and edges (the [u, v] arrows from u to v).', 'Returning a sorted list makes the answer unique and easy to compare.', 'Any analysis that asks which states of a system always come to rest.');

const safeBrute: Approach<GraphIn, number[]> = {
  key: 'brute',
  name: 'Find everything each node reaches, then look for a node that reaches itself',
  idea: 'A node is unsafe exactly when some path from it runs into a loop, that is, when it can reach a node that can reach itself. So run a search from every node to record what it reaches (V searches of O(V + E)), then test each node against that table in O(V). The table costs O(V²) space.',
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const reach = (s) => {
    const seen = new Array(n).fill(false);
    const stack = [...adj[s]];
    while (stack.length > 0) {
      const u = stack.pop();
      if (seen[u]) continue;
      seen[u] = true;
      stack.push(...adj[u]);
    }
    return seen;
  };
  const R = [];
  for (let w = 0; w < n; w++) R.push(reach(w));
  const out = [];
  for (let u = 0; u < n; u++) {
    let safe = true;
    for (let w = 0; w < n; w++) {
      if (R[u][w] && R[w][w]) safe = false;
    }
    if (safe) out.push(u);
  }
  return out;
}`,
  syntaxLines: [12, 14, 22, 24, 26],
  notes: [
    safeFn,
    ...dirAdjNotes(2),
    N(4, 'Defines reach(s), which returns the nodes reachable from s by at least one arrow.', 'Both tests below, "what does u reach" and "does w reach itself", come from this one table.', 'An arrow function running an iterative depth-first search with its own flags.', 'Breadth-first search would find the same set of nodes.', 'Reachability queries: what can this state lead to?'),
    N(5, 'Makes fresh flags for this search.', 'Each start needs its own record of what it reaches.', 'new Array(n).fill(false); this array is also the result.', 'One shared array would mix the answers of different starts.', 'Independent searches from many sources.'),
    N(6, 'Puts the nodes s points to on the stack, not s itself.', 'Then seen[s] ends up true only if a path leads back to s, which is what "s is on a loop" needs.', 'The spread copies adj[s] into a new array.', 'Starting with s itself would mark every node as reaching itself.', 'Seeding a search that must leave its start first.'),
    N(7, 'Keeps going while some node waits on the stack.', 'An empty stack means everything reachable from s is marked.', 'The length is checked before each round.', 'A queue would give the same set of nodes.', 'The main loop of an iterative search.'),
    N(8, 'Takes the most recently pushed node.', 'Last in, first out keeps the search going deep.', 'pop removes and returns the last element.', 'shift would make it breadth-first; the result is the same set.', 'Iterative depth-first search.'),
    N(9, 'Skips a node already marked in this search.', 'Its arrows were already pushed; doing it again could loop forever.', 'continue goes back to the while test.', 'Marking on push would keep the stack smaller.', 'Cycle-safe graph walks.'),
    N(10, 'Marks the node as reachable from s.', 'This flag is the answer the table will store.', 'Sets seen[u] to true.', 'Collecting the nodes in a list would need a separate membership test.', 'Recording the result of a reachability search.'),
    N(11, 'Pushes every node u points to.', 'Whatever u reaches, s reaches too.', 'push with the spread adds all of adj[u] at once.', 'Pushing only unmarked ones saves space; line 9 handles the rest.', 'Growing a search frontier.'),
    N(13, 'Returns the flags: true for every node s can reach.', 'They become one row of the reachability table.', 'The seen array itself is the row.', 'Returning a Set would also work; an array indexes by node number directly.', 'Handing back a search result for later lookups.'),
    N(15, 'Starts the reachability table empty.', 'Row w will say which nodes w can reach.', 'An array of rows, filled next.', 'Computing rows on demand would repeat searches; storing them costs O(V²) space.', 'Precomputing a table that answers many questions.'),
    N(16, 'Fills row w by searching from every node w.', 'The tests below need every row.', 'One reach call per node, pushed in order, so R[w] belongs to node w.', 'This is the expensive part: V searches of O(V + E) each.', 'Building an all-pairs reachability table (transitive closure).'),
    N(17, 'Starts the answer list empty.', 'Safe nodes are appended in ascending order.', 'An array literal.', 'Filtering the node numbers with the same test would also work.', 'Collecting the items that pass a test.'),
    N(18, 'Tests every node, from 0 upwards.', 'The answer must list the safe ones in ascending order.', 'u runs from 0 to n − 1.', 'Going upwards means no sort is needed at the end.', 'Classifying every item in turn.'),
    N(19, 'Assumes u is safe until a reason against it turns up.', 'A single loop within reach is enough to make u unsafe.', 'A flag that line 21 may switch off.', 'An early exit on the first bad node would be a little faster.', 'Checking that every item of a group passes.'),
    N(20, 'Looks at every node w.', 'Any of them might be both reachable from u and on a loop.', 'w runs from 0 to n − 1.', 'Walking only the reachable ones would need a list of them.', 'Testing a pair of conditions across a table.'),
    N(21, 'Marks u unsafe if u reaches some w that reaches itself.', 'Then a path from u can go round w\'s loop forever and never stop at a terminal node.', 'R[u][w] && R[w][w], two table lookups; u itself counts when u is on a loop.', 'Checking only u\'s direct neighbours would miss loops further away.', 'Detecting that a state can lead into an endless cycle.'),
    N(23, 'Adds u to the answer if nothing it reaches lies on a loop.', 'Then every path from u is finite and ends at a node with no outgoing arrows.', 'push appends, keeping ascending order.', 'Nothing else is needed; the order is already right.', 'Keeping the items that passed.'),
    N(25, 'Returns the safe nodes.', 'They are already in ascending order.', 'The array built by the loop.', 'Returning the flags would answer the same question in another shape.', 'Handing back a filtered list.'),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V² + E)', reason: 'V searches, each touching up to V nodes and E arrows, fill a V × V table; then V × V lookups decide safety.' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s), one per node.`, dv(n, edges), []);
    for (const [u, v] of edges) {
      adj[u]?.push(v);
      t.emit('push', 3, `Arrow ${S(u)} → ${S(v)}: add ${S(v)} to the list of node ${S(u)}.`, dv(n, edges, { edge: [u, v] }), [['adj', adj.map((l) => arr(l)).join(' ')]]);
    }
    if (edges.length === 0) t.emit('push', 3, 'There are no arrows, so every list stays empty.', dv(n, edges), []);
    t.emit('define', 4, 'Define reach(s): every node a path of one or more arrows from s can get to.', dv(n, edges), []);
    const R: boolean[][] = [];
    const reach = (s: number): boolean[] => {
      const seen = new Array<boolean>(n).fill(false);
      let stack: number[] = [];
      let cur: number | null = s;
      const pic = () => dv(n, edges, { current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: stack, frontierLabel: `Stack for reach(${S(s)}) (top last)` });
      t.emit('fresh', 5, `reach(${S(s)}): fresh flags, nothing reached yet.`, pic(), [['s', s]]);
      stack = [...(adj[s] ?? [])];
      t.emit('seed', 6, `Push the nodes ${S(s)} points to: ${list(stack)}.`, pic(), [['stack', arr(stack)]]);
      for (;;) {
        t.emit('loop', 7, stack.length > 0 ? `Stack holds ${arr(stack)}.` : `The stack is empty: reach(${S(s)}) is complete.`, pic(), [['stack', arr(stack)]]);
        if (stack.length === 0) break;
        const u = stack.pop() ?? 0;
        cur = u;
        t.emit('pop', 8, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        t.emit('seen', 9, seen[u] ? `Node ${S(u)} is already marked: skip it.` : `Node ${S(u)} is new in this search.`, pic(), [['seen[u]', seen[u] === true]]);
        if (seen[u]) continue;
        seen[u] = true;
        t.emit('mark', 10, `Node ${S(u)} is reachable from ${S(s)}.`, pic(), [['seen[u]', true]]);
        stack.push(...(adj[u] ?? []));
        t.emit('push', 11, (adj[u] ?? []).length > 0 ? `Push the nodes ${S(u)} points to: ${list(adj[u] ?? [])}.` : `Node ${S(u)} has no outgoing arrows.`, pic(), [['stack', arr(stack)]]);
      }
      cur = s;
      t.emit('return', 13, `reach(${S(s)}) = ${list(seen.flatMap((f, i) => (f ? [i] : [])))}${seen[s] ? `, including ${S(s)} itself: it lies on a loop` : ''}.`, pic(), [['row', seen.map((f) => (f ? 'T' : 'F')).join('')]]);
      return seen;
    };
    const loopy = () => R.map((row, w) => (row[w] ? 1 : 0));
    t.emit('init', 15, 'The reachability table starts with no rows.', dv(n, edges), [['R', '[]']]);
    for (let w = 0; w < n; w++) {
      t.emit('row', 16, `Fill row ${S(w)}: search from node ${S(w)}.`, dv(n, edges, { current: w, dist: loopy() }), [['w', w]]);
      R.push(reach(w));
    }
    const out: number[] = [];
    const pic2 = (u: number | null) => dv(n, edges, { current: u, settled: out, frontier: R.flatMap((row, w) => (row[w] ? [w] : [])), frontierLabel: 'On a loop (reach themselves)' });
    t.emit('init', 17, 'The answer starts empty.', pic2(null), [['out', '[]']]);
    for (let u = 0; u < n; u++) {
      t.emit('test', 18, `Is node ${S(u)} safe?`, pic2(u), [['u', u]]);
      let safe = true;
      t.emit('assume', 19, `Assume node ${S(u)} is safe until a loop turns up within its reach.`, pic2(u), [['safe', true]]);
      for (let w = 0; w < n; w++) {
        t.emit('scan', 20, `Look at node ${S(w)}.`, pic2(u), [['w', w]]);
        const bad = R[u]?.[w] === true && R[w]?.[w] === true;
        if (bad) safe = false;
        t.emit('check', 21, bad ? `Node ${S(u)} reaches ${S(w)}, and ${S(w)} lies on a loop: ${S(u)} is not safe.` : R[u]?.[w] ? `Node ${S(u)} reaches ${S(w)}, but ${S(w)} is not on a loop.` : `Node ${S(u)} cannot reach ${S(w)}.`, pic2(u), [['safe', safe]]);
      }
      if (safe) out.push(u);
      t.emit('keep', 23, safe ? `Nothing node ${S(u)} reaches is on a loop: ${S(u)} is safe.` : `Node ${S(u)} is left out.`, pic2(u), [['out', arr(out)]]);
    }
    t.emit('return', 25, `Safe nodes: ${list(out)}.`, pic2(null), [['out', arr(out)]]);
    return out;
  },
};

export const eventualSafeStates: AlgorithmDef<GraphIn, number[]> = {
  id: 'eventual-safe-states',
  title: 'Find eventual safe states',
  source: credit(425, 'Find eventual safe states', 393, 'find-eventual-safe-states'),
  family: 'graph',
  catalogueIds: ['t0425'],
  ...safeInput,
  optimalName: "Reverse the arrows and run Kahn's algorithm from the terminal nodes",
  approaches: [safeBrute],
  listing: `function solve({ n, edges }) {
  const rev = Array.from({ length: n }, () => []);
  const outdeg = new Array(n).fill(0);
  for (const [u, v] of edges) {
    rev[v].push(u);
    outdeg[u]++;
  }
  const queue = [];
  for (let u = 0; u < n; u++) {
    if (outdeg[u] === 0) queue.push(u);
  }
  const safe = new Array(n).fill(false);
  while (queue.length > 0) {
    const v = queue.shift();
    safe[v] = true;
    for (const u of rev[v]) {
      outdeg[u]--;
      if (outdeg[u] === 0) queue.push(u);
    }
  }
  const out = [];
  for (let u = 0; u < n; u++) {
    if (safe[u]) out.push(u);
  }
  return out;
}`,
  syntaxLines: [7, 11, 19, 20, 24, 26],
  notes: [
    safeFn,
    N(2, 'Creates one empty list per node for the arrows reversed.', 'When a node is proved safe, the nodes pointing at it need to hear about it, so arrows are stored backwards.', 'Array.from with a function makes n separate arrays.', 'Keeping forward lists and scanning all of them for each safe node would cost O(E) per node.', 'Reverse dependency lists: "who depends on me?"'),
    N(3, 'Creates a counter per node of arrows not yet proved to lead somewhere safe.', 'A node is safe once every one of its arrows leads to a safe node, that is, when the counter reaches zero.', 'new Array(n).fill(0), one count per node.', 'Rechecking all of a node\'s arrows each time would repeat work.', 'Counting unresolved dependencies per item.'),
    N(4, 'Walks the arrows in typed order.', 'Each arrow fills one reversed list and one counter.', 'Destructuring names the tail u and the head v.', 'The order only affects which order the queue sees nodes in, not the answer.', 'Loading a graph from a list of pairs.'),
    N(5, 'Stores the arrow backwards: v remembers that u points to it.', 'When v turns out safe, u has one arrow fewer to worry about.', 'push onto rev[v], not adj[u].', 'This reversal is the whole trick: it turns "all arrows lead to safety" into Kahn\'s in-degree countdown.', 'Inverting a relation to propagate results backwards.'),
    N(6, 'Counts the arrow as one of u\'s outgoing arrows.', 'All of them must lead to safe nodes before u is safe.', 'The ++ operator on outdeg[u].', 'Reading adj[u].length would need the forward lists as well.', 'Counting out-links per page or calls per function.'),
    N(8, 'Starts the queue empty.', 'It will hold nodes proved safe whose news has not been passed backwards yet.', 'An array used as a first-in, first-out queue.', 'A stack would work too; the set of safe nodes does not depend on the order.', 'A work list in a propagation algorithm.'),
    N(9, 'Looks at every node once.', 'Terminal nodes, with no outgoing arrows, are safe straight away.', 'u runs from 0 to n − 1.', 'Same seeding step as Kahn\'s algorithm.', 'Finding the starting points of a backwards propagation.'),
    N(10, 'Queues the node if it has no outgoing arrows.', 'A terminal node is safe by definition: every path from it has already ended.', 'Compares the counter with 0 and pushes the node.', 'Other nodes join later, when their last arrow is resolved.', 'Seeding a propagation from the obvious answers.'),
    N(12, 'Makes one "safe" flag per node, all false.', 'Nodes are flagged as they leave the queue; the answer is read from these flags.', 'new Array(n).fill(false).', 'Pushing to an output list and sorting it at the end would also work.', 'Recording a yes-or-no result per node.'),
    N(13, 'Repeats while some proved-safe node is waiting.', 'Each one may make a node pointing at it safe as well.', 'The length is checked before each round.', 'When the queue empties, every node still unflagged can reach a loop.', 'The main loop of a backwards propagation.'),
    N(14, 'Takes the oldest waiting node.', 'Its safety is settled; now it is passed on.', 'shift removes and returns element 0.', 'pop would give a different processing order but the same answer.', 'Processing a work list in arrival order.'),
    N(15, 'Flags the node as safe.', 'Every arrow out of it leads to safe nodes (or there are none).', 'Sets safe[v] to true.', 'Flagging on queueing would give the same final flags.', 'Committing a result once it is proved.'),
    N(16, 'Walks the nodes that point to the safe node.', 'Each of them has one arrow fewer leading to the unknown.', 'for...of over rev[v], the reversed list.', 'Scanning every arrow to find them would cost O(E) per node.', 'Notifying dependants that something they wait on is done.'),
    N(17, 'Takes one off that node\'s unresolved count.', 'Its arrow to v is now known to lead somewhere safe.', 'The -- operator on outdeg[u].', 'Storing which arrows are resolved is unnecessary; the count is enough.', 'Ticking off a resolved dependency.'),
    N(18, 'Queues that node once all its arrows lead to safe nodes.', 'Then every path from it ends safely too.', 'Compares the counter with 0 and pushes the node.', 'A node on a loop never reaches 0: its loop arrow waits on itself forever.', 'Releasing an item when its last dependency resolves.'),
    N(21, 'Starts the answer list empty.', 'Safe nodes are copied in ascending order.', 'An array literal.', 'Sorting the processing order would also work, at O(V log V).', 'Collecting the items that passed.'),
    N(22, 'Looks at every node from 0 upwards.', 'The answer must be in ascending order.', 'u runs from 0 to n − 1.', 'Going upwards avoids a sort.', 'Turning flags into a sorted list.'),
    N(23, 'Keeps the node if it is flagged safe.', 'Those are exactly the nodes from which every path stops.', 'push appends in ascending order.', 'filter on the node numbers would be a one-line alternative.', 'Reading a result out of a flag array.'),
    N(25, 'Returns the safe nodes.', 'They are in ascending order, as asked.', 'The array built by the loop.', 'Nothing else is needed.', 'Handing back a filtered list.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building the reversed lists reads each arrow once; each node is queued at most once and each reversed arrow is followed once. The lists hold E entries; the counters, flags and queue hold V.' },
  run({ n, edges }, t) {
    const rev: number[][] = Array.from({ length: n }, () => []);
    const outdeg = new Array<number>(n).fill(0);
    const queue: number[] = [];
    const safe = new Array<boolean>(n).fill(false);
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => dv(n, edges, { current: cur, settled: safe.flatMap((f, i) => (f ? [i] : [])), frontier: queue, frontierLabel: 'Queue: proved safe, not yet passed on', dist: outdeg.map((d) => d), edge });
    t.emit('rev', 2, `Make ${S(n)} empty reversed list(s), one per node.`, pic(), []);
    t.emit('outdeg', 3, 'Every count of unresolved arrows starts at 0 (the numbers on the nodes).', pic(), [['outdeg', arr(outdeg)]]);
    for (const [u, v] of edges) {
      edge = [u, v];
      t.emit('edge', 4, `Next arrow: ${S(u)} → ${S(v)}.`, pic(), [['u', u], ['v', v]]);
      rev[v]?.push(u);
      t.emit('push', 5, `Node ${S(v)} records that ${S(u)} points to it.`, pic(), [['rev', rev.map((l) => arr(l)).join(' ')]]);
      outdeg[u] = (outdeg[u] ?? 0) + 1;
      t.emit('outdeg', 6, `Node ${S(u)} has ${S(outdeg[u])} outgoing arrow(s) so far.`, pic(), [['outdeg', arr(outdeg)]]);
    }
    edge = null;
    if (edges.length === 0) t.emit('edge', 4, 'There are no arrows: every node is terminal.', pic(), []);
    t.emit('init', 8, 'The queue starts empty.', pic(), [['queue', '[]']]);
    for (let u = 0; u < n; u++) {
      cur = u;
      t.emit('scan', 9, `Check node ${S(u)}.`, pic(), [['u', u]]);
      if (outdeg[u] === 0) queue.push(u);
      t.emit('seed', 10, outdeg[u] === 0 ? `Node ${S(u)} has no outgoing arrows: it is terminal, so safe.` : `Node ${S(u)} has ${S(outdeg[u])} outgoing arrow(s): not known yet.`, pic(), [['queue', arr(queue)]]);
    }
    cur = null;
    t.emit('init', 12, 'No node is flagged safe yet.', pic(), [['safe', 'all false']]);
    for (;;) {
      t.emit('loop', 13, queue.length > 0 ? `${S(queue.length)} node(s) wait to be passed on: ${list(queue)}.` : 'The queue is empty: no more nodes can be proved safe.', pic(), [['queue', arr(queue)]]);
      if (queue.length === 0) break;
      const v = queue.shift() ?? 0;
      cur = v;
      t.emit('dequeue', 14, `Take node ${S(v)} from the queue.`, pic(), [['v', v]]);
      safe[v] = true;
      t.emit('safe', 15, `Flag node ${S(v)} as safe.`, pic(), [['safe[v]', true]]);
      for (const u of rev[v] ?? []) {
        edge = [u, v];
        t.emit('back', 16, `Node ${S(u)} points to the safe node ${S(v)}.`, pic(), [['u', u]]);
        outdeg[u] = (outdeg[u] ?? 0) - 1;
        t.emit('outdeg', 17, `Node ${S(u)} has ${S(outdeg[u])} arrow(s) left that are not yet known to be safe.`, pic(), [['outdeg[u]', outdeg[u]]]);
        if (outdeg[u] === 0) queue.push(u);
        t.emit('release', 18, outdeg[u] === 0 ? `Every arrow out of ${S(u)} leads to a safe node: ${S(u)} is safe too.` : `Node ${S(u)} still has an arrow that might lead into a loop.`, pic(), [['queue', arr(queue)]]);
      }
      edge = null;
    }
    cur = null;
    const out: number[] = [];
    t.emit('init', 21, 'The answer starts empty.', pic(), [['out', '[]']]);
    for (let u = 0; u < n; u++) {
      cur = u;
      t.emit('scan', 22, `Read the flag of node ${S(u)}.`, pic(), [['u', u]]);
      if (safe[u]) out.push(u);
      t.emit('keep', 23, safe[u] ? `Node ${S(u)} is safe: add it.` : `Node ${S(u)} can reach a loop: leave it out.`, pic(), [['out', arr(out)]]);
    }
    cur = null;
    t.emit('return', 25, `Safe nodes: ${list(out)}.`, pic(), [['out', arr(out)]]);
    return out;
  },
  oracle: ({ n, edges }) => {
    // Grow the safe set until it stops changing: a node is safe when all its arrows lead into it.
    const safe = new Set<number>();
    for (let changed = true; changed; ) {
      changed = false;
      for (let u = 0; u < n; u++) {
        if (safe.has(u)) continue;
        if (edges.filter(([a]) => a === u).every(([, b]) => safe.has(b))) {
          safe.add(u);
          changed = true;
        }
      }
    }
    return [...safe].sort((a, b) => a - b);
  },
  format: (o) => (o.length === 0 ? 'none' : o.join(' ')),
  teaching: {
    statement: 'A directed graph has n nodes numbered 0 to n − 1. A node with no outgoing arrows is terminal. A node is safe when every path that starts there, whichever arrows you choose, ends at a terminal node. List the safe nodes in ascending order.',
    inputFormat: 'n (1 to 8), then the arrows as pairs like 0-1, 1-2 (from-to). No self-loops or repeated arrows.',
    outputFormat: 'The safe nodes in ascending order, separated by spaces, or "none" when no node is safe.',
    intuition: 'Safety spreads backwards from the dead ends. A terminal node is safe. A node is safe as soon as all of its arrows lead to safe nodes. A node on a loop can never get there, because one of its arrows always waits on the loop itself, and neither can any node with an arrow into such a trap.',
    bruteForce: 'For every node, search to find everything it can reach, keeping the results as a table. A node is unsafe when it reaches a node that reaches itself (a node on a loop). V searches: O(V × (V + E)) time and O(V²) space.',
    optimal: "Reverse every arrow and count each node's outgoing arrows. Queue the terminal nodes (count 0). Each time a node is proved safe, walk its reversed arrows and decrement the counts; a node whose count reaches 0 is safe too. This is Kahn's algorithm on the reversed graph, O(V + E). A DFS with three colours (unvisited, on the path, finished-safe) is the other standard answer.",
    edgeCases: ['A graph with no cycle: every node is safe.', 'Every node on one big loop: nothing is safe, so the answer is "none".', 'A single node with no arrows is terminal, so it is safe.', 'A node with one arrow to a safe node and one arrow into a loop is unsafe: every path must end safely, not just one.'],
    mistakes: ['Calling a node safe when just one of its paths ends at a terminal node.', 'Forgetting the nodes that only lead into a loop without being on it.', 'Returning the nodes in the order they were proved safe instead of ascending order.', 'Counting incoming arrows instead of outgoing ones when the arrows are reversed.'],
    hints: ['Which nodes are obviously safe?', 'If all of a node\'s arrows lead to safe nodes, what is that node?', 'Kahn\'s algorithm frees a node when its last incoming arrow is resolved. What if you reverse the arrows?'],
    interview: 'Recognise it as "nodes that cannot reach a cycle". Give the reversed-graph Kahn solution in O(V + E), and the DFS colouring alternative (a node is unsafe if its DFS meets the current path). Mention that self-loops in the original make a node unsafe immediately.',
  },
  examples: [
    { name: 'A loop and a safe branch', raw: { n: '7', edges: '0-1, 1-2, 2-0, 3-0, 3-4, 4-5, 6-4, 6-3' }, why: 'Nodes 0, 1, 2 form a loop; 3 and 6 can walk into it. Only 4 and 5 are safe, even though 6 also points to 4.' },
    { name: 'No cycle at all', raw: { n: '4', edges: '0-1, 0-2, 2-3, 1-3' }, why: 'Every path ends at node 3, so every node is safe: 0 1 2 3.' },
    { name: 'Everything on one loop', raw: { n: '3', edges: '0-1, 1-2, 2-0' }, why: 'No node is terminal, so the queue never starts and nothing is safe.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'One node with no arrows is terminal, so it is safe.' },
  ],
  generate: (rand) => randomDigraph(rand, { maxN: 8, maxEdges: 12, backChance: 0.7 }),
};

// ───────────────────────────── 394 Course Schedule I ─────────────────────────────

interface CourseIn {
  readonly n: number;
  /** [a, b]: course a needs course b first, so the arrow runs b → a. */
  readonly prereq: Edge[];
}

const courseInput = {
  fields: [
    { name: 'n', label: 'Number of courses', hint: 'Courses are numbered 0 to n − 1. 1 to 8.' },
    { name: 'prereq', label: 'Prerequisites', hint: 'Pairs a-b meaning "course a needs course b first", like 2-0, 3-2; commas or new lines between them. Up to 12; may be empty.', multiline: true },
  ],
  limits: '1–8 courses, 0–12 prerequisite pairs, no course listed as its own prerequisite and no pair repeated. (The original allows 2000 courses and 5000 pairs; this size keeps every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<CourseIn> {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    const p = edgePairs(raw['prereq'], 'prereq', n.input, { maxEdges: 12, directed: true });
    if (!p.ok) return p;
    return { ok: true, input: { n: n.input, prereq: p.input } };
  },
};
/** The prerequisite pairs as arrows "take b, then a". */
const arrows = (prereq: ReadonlyArray<Edge>): Edge[] => prereq.map(([a, b]) => [b, a]);
const randomCourses = (rand: () => number) => {
  const g = randomDigraph(rand, { maxN: 8, maxEdges: 12, backChance: 0.5 });
  return { n: g.n, prereq: g.edges };
};

const csFn = N(1, 'Declares solve, which answers whether every course can be finished.', 'The playground and the tests call solve with the course count and the prerequisite pairs.', 'Destructuring names n (the number of courses) and prereq (pairs [a, b]: a needs b first).', 'A plain true or false is all the question asks for.', 'Checking that a plan with dependencies can be carried out at all.');

const csBrute: Approach<CourseIn, boolean> = {
  key: 'brute',
  name: 'Sweep the courses again and again, taking any whose prerequisites are done',
  idea: 'Act like a student: go through the courses and take every one whose prerequisites are all done, checking the whole pair list each time. Repeat the sweep while it still takes something. If a sweep takes nothing and courses remain, they wait on each other. Up to V sweeps of V courses × E pairs: O(V² × E).',
  listing: `function solve({ n, prereq }) {
  const done = new Array(n).fill(false);
  let taken = 0;
  let progress = true;
  while (progress) {
    progress = false;
    for (let c = 0; c < n; c++) {
      if (done[c]) continue;
      const ready = prereq.every(([a, b]) => a !== c || done[b]);
      if (ready) {
        done[c] = true;
        taken++;
        progress = true;
      }
    }
  }
  return taken === n;
}`,
  syntaxLines: [14, 15, 16, 18],
  notes: [
    csFn,
    N(2, 'Makes one "done" flag per course, all false.', 'A course can be taken once every course it needs is done.', 'new Array(n).fill(false), indexed by course number.', 'A Set of finished courses works too; an array is simpler for 0 to n − 1.', 'Tracking which tasks of a plan are complete.'),
    N(3, 'Counts the courses taken so far.', 'At the end, all n must have been taken.', 'A plain counter starting at 0.', 'Counting the true flags at the end would give the same number.', 'Measuring progress through a list of tasks.'),
    N(4, 'Lets the first sweep run.', 'The loop keeps sweeping only while a sweep makes progress.', 'A flag that starts true so the while loop is entered.', 'A do...while loop would avoid the initial true.', 'Repeating a pass until nothing changes (a fixed point).'),
    N(5, 'Sweeps again while the last sweep took at least one course.', 'A new course may have become possible only because of something taken in the last sweep.', 'The flag is tested before every sweep.', 'A fixed count of n sweeps would also be enough, but could waste sweeps.', 'Iterating to a fixed point.'),
    N(6, 'Resets the flag at the start of each sweep.', 'Only a course taken in this sweep may set it again.', 'Sets progress to false.', 'Forgetting this line makes the loop run forever.', 'Detecting whether a pass changed anything.'),
    N(7, 'Looks at every course in number order.', 'Any course not yet done might now be possible.', 'c runs from 0 to n − 1.', 'Kahn\'s algorithm looks only at courses whose last prerequisite just finished.', 'Scanning every candidate in a pass.'),
    N(8, 'Skips courses already done.', 'A course is taken once.', 'continue moves to the next course.', 'Taking it again would count it twice.', 'Skipping finished work.'),
    N(9, 'Checks every pair: each pair about course c must have its prerequisite done.', 'Course c may be taken only when nothing it needs is still missing.', 'every returns true when, for all pairs, either the pair is not about c or b is done.', 'Scanning all E pairs for every course is the cost Kahn\'s in-degree counts avoid.', 'Checking that every precondition of a step holds.'),
    N(10, 'Takes the course if it is ready.', 'All its prerequisites are finished.', 'A plain if on the flag just computed.', 'Taking it at once (not after the sweep) lets later courses in the same sweep use it.', 'Acting as soon as a condition holds.'),
    N(11, 'Marks the course done.', 'Courses that need it may now be possible.', 'Sets done[c] to true.', 'Same role as placing a node in a topological order.', 'Recording a completed step.'),
    N(12, 'Adds one to the count of courses taken.', 'The count is compared with n at the end.', 'The ++ operator.', 'An order list would also record the sequence; here only the count matters.', 'Counting completed items.'),
    N(13, 'Records that this sweep made progress.', 'Another sweep might now take more courses.', 'Sets progress to true.', 'Without it the loop would stop after one sweep.', 'Signalling that a pass changed something.'),
    N(17, 'Answers true exactly when every course was taken.', 'If some were never ready, they wait on each other in a loop and can never be taken.', 'Compares the count with n.', 'Checking every done flag is the same test in another form.', 'Deciding success from a completion count.'),
  ],
  complexity: { time: 'O(V² × E)', space: 'O(V)', reason: 'Up to V + 1 sweeps; each looks at V courses and, for each one not done, checks all E pairs. Only the flags and two counters are stored.' },
  run({ n, prereq }, t) {
    const A = arrows(prereq);
    const done = new Array<boolean>(n).fill(false);
    let cur: number | null = null;
    const pic = () => dv(n, A, { current: cur, settled: done.flatMap((f, i) => (f ? [i] : [])) });
    t.emit('init', 2, `No course is done yet: ${S(n)} false flag(s).`, pic(), [['done', 'all false']]);
    let taken = 0;
    t.emit('init', 3, 'No course taken yet.', pic(), [['taken', 0]]);
    let progress = true;
    t.emit('init', 4, 'Allow the first sweep.', pic(), [['progress', true]]);
    let sweep = 0;
    for (;;) {
      cur = null;
      t.emit('loop', 5, progress ? `Start sweep ${S(sweep + 1)}.` : `Sweep ${S(sweep)} took nothing: stop sweeping.`, pic(), [['progress', progress]]);
      if (!progress) break;
      sweep++;
      progress = false;
      t.emit('reset', 6, 'Nothing taken in this sweep yet.', pic(), [['progress', false]]);
      for (let c = 0; c < n; c++) {
        cur = c;
        t.emit('course', 7, `Look at course ${S(c)}.`, pic(), [['c', c]]);
        t.emit('skip', 8, done[c] ? `Course ${S(c)} is already done: skip it.` : `Course ${S(c)} is not done yet.`, pic(), [['done[c]', done[c] === true]]);
        if (done[c]) continue;
        const needs = prereq.filter(([a]) => a === c).map(([, b]) => b);
        const missing = needs.filter((b) => !done[b]);
        const ready = missing.length === 0;
        t.emit('check', 9, needs.length === 0 ? `Scan all ${S(prereq.length)} pair(s): course ${S(c)} needs nothing, so it is ready.` : ready ? `Scan all ${S(prereq.length)} pair(s): course ${S(c)} needs ${list(needs)}, all done. Ready.` : `Scan all ${S(prereq.length)} pair(s): course ${S(c)} still needs ${list(missing)}. Not ready.`, pic(), [['ready', ready]]);
        t.emit('if', 10, ready ? `Course ${S(c)} is ready: take it.` : `Course ${S(c)} has to wait for a later sweep.`, pic(), [['ready', ready]]);
        if (ready) {
          done[c] = true;
          t.emit('take', 11, `Mark course ${S(c)} done.`, pic(), [['done[c]', true]]);
          taken++;
          t.emit('count', 12, `${S(taken)} course(s) taken so far.`, pic(), [['taken', taken]]);
          progress = true;
          t.emit('progress', 13, 'This sweep made progress.', pic(), [['progress', true]]);
        }
      }
    }
    const ok = taken === n;
    t.emit('return', 17, ok ? `All ${S(n)} course(s) were taken: true.` : `Only ${S(taken)} of ${S(n)} course(s) could be taken; the rest wait on each other: false.`, pic(), [['result', ok]]);
    return ok;
  },
};

export const courseSchedule: AlgorithmDef<CourseIn, boolean> = {
  id: 'course-schedule',
  title: 'Course Schedule I',
  source: credit(28, 'Course Schedule I', 394, 'course-schedule-i'),
  family: 'graph',
  catalogueIds: ['t0028'],
  ...courseInput,
  optimalName: "Kahn's algorithm: count how many courses can be taken",
  approaches: [csBrute],
  listing: `function solve({ n, prereq }) {
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [a, b] of prereq) {
    adj[b].push(a);
    indeg[a]++;
  }
  const queue = [];
  for (let c = 0; c < n; c++) {
    if (indeg[c] === 0) queue.push(c);
  }
  let taken = 0;
  while (queue.length > 0) {
    const c = queue.shift();
    taken++;
    for (const next of adj[c]) {
      indeg[next]--;
      if (indeg[next] === 0) queue.push(next);
    }
  }
  return taken === n;
}`,
  syntaxLines: [7, 11, 19, 20, 22],
  notes: [
    csFn,
    N(2, 'Creates one empty list per course of the courses it unlocks.', 'When a course is taken, the courses that need it must be told.', 'Array.from with a function makes n separate arrays.', 'Scanning all pairs after each course (the brute force) costs O(E) every time.', 'Building "who depends on me" lists for a dependency graph.'),
    N(3, 'Creates a count per course of prerequisites not yet taken.', 'A course can be taken when its count is zero.', 'new Array(n).fill(0).', 'Rechecking every pair for every course is the slow alternative.', 'Counting unmet prerequisites per task.'),
    N(4, 'Walks the pairs [a, b]: course a needs course b.', 'Each pair is one arrow b → a in the dependency graph.', 'Destructuring names the course a and its prerequisite b.', 'Getting the direction backwards still gives the right true/false here, but the wrong order in Course Schedule II.', 'Reading prerequisite or dependency pairs.'),
    N(5, 'Records that taking b unlocks a step towards a.', 'The arrow runs from the prerequisite to the course that needs it.', 'push onto adj[b], not adj[a].', 'Storing it the other way round would need reversed thinking everywhere else.', 'Directed edges from a dependency to its dependant.'),
    N(6, 'Adds one to the number of prerequisites course a still needs.', 'a cannot be taken until this count drops to zero.', 'The ++ operator on indeg[a].', 'A list of missing prerequisites per course would cost more and is not needed.', 'Counting incoming dependencies.'),
    N(8, 'Starts the queue of takeable courses empty.', 'It will hold courses whose prerequisites are all done.', 'An array used as a first-in, first-out queue.', 'A stack would work too: any takeable course can go next.', 'A ready queue of jobs that can start.'),
    N(9, 'Looks at every course once.', 'Courses with no prerequisites can be taken first.', 'c runs from 0 to n − 1.', 'Same seeding step as every use of Kahn\'s algorithm.', 'Finding the starting points of a plan.'),
    N(10, 'Queues the course if it needs nothing.', 'A prerequisite count of zero means it is takeable now.', 'Compares the count with 0 and pushes the course.', 'Other courses join when their last prerequisite is taken.', 'Seeding a work queue with independent jobs.'),
    N(12, 'Counts the courses taken so far.', 'The answer is whether all n get taken.', 'A plain counter.', 'Keeping the order itself is what Course Schedule II needs; here a count is enough.', 'Counting completed work.'),
    N(13, 'Repeats while some course is takeable.', 'When the queue empties, either everything is taken or the rest wait on each other.', 'The length is checked before each round.', 'There is no need to sweep all courses again: only newly freed ones join.', 'The main loop of Kahn\'s algorithm.'),
    N(14, 'Takes the oldest takeable course.', 'Its prerequisites are all done.', 'shift removes and returns element 0.', 'Any takeable course would do; the count at the end is the same.', 'Processing a ready queue.'),
    N(15, 'Adds one to the count of courses taken.', 'This course is now done.', 'The ++ operator.', 'Pushing it to an order list would answer Course Schedule II.', 'Counting completed items.'),
    N(16, 'Walks the courses that needed this one.', 'Each of them has one prerequisite fewer to wait for.', 'for...of over adj[c].', 'Scanning every pair instead would cost O(E) per course.', 'Notifying dependants that a job finished.'),
    N(17, 'Takes one off that course\'s missing count.', 'Course c, one of its prerequisites, is now done.', 'The -- operator on indeg[next].', 'Removing the pair from a list would be slower.', 'Ticking off a met prerequisite.'),
    N(18, 'Queues that course once it needs nothing more.', 'All its prerequisites are now taken.', 'Compares the count with 0 and pushes it.', 'Checking right after the decrement queues each course exactly once.', 'Releasing a job when its last dependency finishes.'),
    N(21, 'Answers true exactly when every course was taken.', 'Courses on a loop of prerequisites never reach a count of zero, so they are never taken.', 'Compares the counter with n.', 'A DFS cycle check (as in problem 392) gives the same answer.', 'Deciding whether a dependency plan is possible.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Each pair is read once to build the lists and counts, each course is queued at most once, and each arrow is followed once when its prerequisite is taken. The lists hold E entries.' },
  run({ n, prereq }, t) {
    const A = arrows(prereq);
    const adj: number[][] = Array.from({ length: n }, () => []);
    const indeg = new Array<number>(n).fill(0);
    const queue: number[] = [];
    const took: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => dv(n, A, { current: cur, settled: took, frontier: queue, frontierLabel: 'Queue: takeable now', dist: indeg.map((d, i) => (took.includes(i) ? null : d)), edge });
    t.emit('adj', 2, `Make ${S(n)} empty "unlocks" list(s), one per course.`, pic(), []);
    t.emit('indeg', 3, 'Every count of missing prerequisites starts at 0 (the numbers on the courses).', pic(), [['indeg', arr(indeg)]]);
    for (const [a, b] of prereq) {
      edge = [b, a];
      t.emit('pair', 4, `Pair ${S(a)}-${S(b)}: course ${S(a)} needs course ${S(b)} first.`, pic(), [['a', a], ['b', b]]);
      adj[b]?.push(a);
      t.emit('push', 5, `Taking ${S(b)} brings ${S(a)} closer: add ${S(a)} to the list of ${S(b)}.`, pic(), [['adj', adj.map((l) => arr(l)).join(' ')]]);
      indeg[a] = (indeg[a] ?? 0) + 1;
      t.emit('indeg', 6, `Course ${S(a)} now waits for ${S(indeg[a])} course(s).`, pic(), [['indeg', arr(indeg)]]);
    }
    edge = null;
    if (prereq.length === 0) t.emit('pair', 4, 'There are no prerequisites: every course can be taken at once.', pic(), []);
    t.emit('init', 8, 'The queue starts empty.', pic(), [['queue', '[]']]);
    for (let c = 0; c < n; c++) {
      cur = c;
      t.emit('scan', 9, `Check course ${S(c)}.`, pic(), [['c', c]]);
      if (indeg[c] === 0) queue.push(c);
      t.emit('seed', 10, indeg[c] === 0 ? `Course ${S(c)} needs nothing: it is takeable now.` : `Course ${S(c)} waits for ${S(indeg[c])} course(s).`, pic(), [['queue', arr(queue)]]);
    }
    cur = null;
    let taken = 0;
    t.emit('init', 12, 'No course taken yet.', pic(), [['taken', 0]]);
    for (;;) {
      t.emit('loop', 13, queue.length > 0 ? `${S(queue.length)} course(s) takeable: ${list(queue)}.` : 'No course is takeable any more.', pic(), [['queue', arr(queue)]]);
      if (queue.length === 0) break;
      const c = queue.shift() ?? 0;
      cur = c;
      t.emit('dequeue', 14, `Take course ${S(c)} from the front of the queue.`, pic(), [['c', c]]);
      taken++;
      took.push(c);
      t.emit('count', 15, `${S(taken)} course(s) taken so far.`, pic(), [['taken', taken]]);
      for (const next of adj[c] ?? []) {
        edge = [c, next];
        t.emit('unlock', 16, `Course ${S(next)} needed course ${S(c)}.`, pic(), [['next', next]]);
        indeg[next] = (indeg[next] ?? 0) - 1;
        t.emit('indeg', 17, `Course ${S(next)} now waits for ${S(indeg[next])} course(s).`, pic(), [['indeg[next]', indeg[next]]]);
        if (indeg[next] === 0) queue.push(next);
        t.emit('release', 18, indeg[next] === 0 ? `Course ${S(next)} needs nothing more: it joins the queue.` : `Course ${S(next)} still has a prerequisite to wait for.`, pic(), [['queue', arr(queue)]]);
      }
      edge = null;
    }
    cur = null;
    const ok = taken === n;
    t.emit('return', 21, ok ? `All ${S(n)} course(s) were taken: true.` : `Only ${S(taken)} of ${S(n)} course(s) were taken; the rest wait on each other in a loop: false.`, pic(), [['result', ok]]);
    return ok;
  },
  oracle: ({ n, prereq }) => findCycle(n, arrows(prereq)) === null,
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'There are n courses numbered 0 to n − 1. Each pair a-b says course a can only be taken after course b. Decide whether it is possible to take every course.',
    inputFormat: 'n (1 to 8), then the prerequisite pairs like 2-0, 3-2, where a-b means "a needs b first". No course needs itself and no pair repeats.',
    outputFormat: 'true if all n courses can be taken, otherwise false.',
    intuition: 'Draw an arrow from each prerequisite to the course that needs it. Everything can be taken exactly when the arrows never loop back on themselves: a loop like "0 needs 2, 2 needs 1, 1 needs 0" can never be started. So this is cycle detection in a directed graph, and Kahn\'s algorithm answers it by counting how many courses it manages to take.',
    bruteForce: 'Sweep through the courses repeatedly, taking any course whose prerequisites are all done (checking all pairs each time), until a sweep takes nothing. Then check whether everything was taken. O(V² × E).',
    optimal: "Kahn's algorithm: count each course's missing prerequisites, queue the courses that need nothing, and each time a course is taken, decrement the courses it unlocks, queuing any that reach zero. If the number taken equals n, the answer is true. O(V + E). A DFS cycle check on the same arrows gives the same answer.",
    edgeCases: ['No prerequisites at all: every course can be taken, true.', 'A single course: true.', 'Two courses that need each other: false.', 'A loop in one part of the plan makes the whole answer false, even if the other courses are fine.'],
    mistakes: ['Reading the pair the wrong way round, as "b needs a". (The true/false answer survives, but the order in Course Schedule II does not.)', 'Returning true when the queue empties, without checking that all n courses were taken.', 'Treating the prerequisites as undirected, which turns every chain into a "cycle".', 'Adding a course to the queue every time its count drops instead of only when it reaches zero.'],
    hints: ['What shape of prerequisites makes a plan impossible?', 'Which courses can you take on day one?', 'If you count the courses Kahn\'s algorithm manages to take, what does a short count tell you?'],
    interview: 'Say it is cycle detection on a directed graph. Confirm the pair direction with the interviewer, then give Kahn\'s algorithm in O(V + E) (or DFS with an on-path flag), and point out that Course Schedule II is the same code returning the order.',
  },
  examples: [
    { name: 'A branching plan', raw: { n: '4', prereq: '1-0, 2-1, 3-1' }, why: 'Course 0 first, then 1, which unlocks both 2 and 3. Everything can be taken: true.' },
    { name: 'Three courses in a loop', raw: { n: '3', prereq: '0-2, 2-1, 1-0' }, why: 'Each course waits on another one in the loop, so nothing can ever start: false.' },
    { name: 'Single course', raw: { n: '1', prereq: '' }, why: 'The smallest case: one course with no prerequisites, true.' },
    { name: 'Fine part, stuck part', raw: { n: '5', prereq: '1-0, 2-1, 3-4, 4-3' }, why: 'Courses 0, 1, 2 can be taken, but 3 and 4 need each other: only 3 of 5 are taken, false.' },
  ],
  generate: randomCourses,
};

// ───────────────────────────── 395 Course Schedule II ─────────────────────────────

const cs2Fn = N(1, 'Declares solve, which returns an order to take every course, or an empty list if there is none.', 'The playground and the tests call solve with the course count and the prerequisite pairs.', 'Destructuring names n (the number of courses) and prereq (pairs [a, b]: a needs b first).', 'An empty array for "impossible" matches the original and keeps the return type one array.', 'Producing a build order, an install order or a study plan.');

const cs2Brute: Approach<CourseIn, number[]> = {
  key: 'brute',
  name: 'Each round, scan for the smallest course whose prerequisites are all done',
  idea: 'Build the plan one course per round: scan the courses from 0 upwards and take the first one not yet done whose prerequisites are all done, checking the whole pair list for each candidate. If a round finds nothing while courses remain, they wait on each other and the answer is empty. V rounds of up to V courses × E pairs: O(V² × E).',
  listing: `function solve({ n, prereq }) {
  const done = new Array(n).fill(false);
  const order = [];
  while (order.length < n) {
    let pick = -1;
    for (let c = 0; c < n && pick === -1; c++) {
      if (!done[c] && prereq.every(([a, b]) => a !== c || done[b])) pick = c;
    }
    if (pick === -1) return [];
    done[pick] = true;
    order.push(pick);
  }
  return order;
}`,
  syntaxLines: [8, 12, 14],
  notes: [
    cs2Fn,
    N(2, 'Makes one "done" flag per course, all false.', 'A course can be taken once every course it needs is done.', 'new Array(n).fill(false), indexed by course number.', 'A Set of finished courses works too.', 'Tracking which steps of a plan are complete.'),
    N(3, 'Starts the plan empty.', 'One course is appended per round.', 'An array literal that grows to n entries.', 'Only the count would answer Course Schedule I; here the order itself is the answer.', 'Building a schedule step by step.'),
    N(4, 'Runs one round per course until all are planned.', 'Each successful round places exactly one course.', 'The plan length is compared with n before each round.', 'A for loop over n rounds would do the same.', 'Repeating a selection until a plan is complete.'),
    N(5, 'Starts this round with no course picked.', '-1 is not a course number, so it means "nothing found yet".', 'A plain variable the scan may overwrite.', 'null would work too; -1 keeps the type a number.', 'A "not found" marker for a search.'),
    N(6, 'Scans the courses from 0 upwards until one is picked.', 'The fixed rule is "smallest takeable course first", so the first hit is the one.', 'The loop condition also stops as soon as pick is set.', 'Collecting all takeable courses and taking the minimum gives the same course.', 'Finding the first item that passes a test.'),
    N(7, 'Picks c if it is not done and every pair about c has its prerequisite done.', 'Such a course can be taken right now.', 'every checks all E pairs: either the pair is not about c, or b is done.', 'Keeping a count of missing prerequisites (Kahn\'s algorithm) avoids rescanning the pairs.', 'Checking every precondition of a step.'),
    N(9, 'Gives up with an empty plan if nothing could be picked.', 'Courses remain, but each one waits for another remaining course: a loop.', 'Returns [] straight away.', 'Returning the partial plan would wrongly look like an answer.', 'Reporting that a dependency plan is impossible.'),
    N(10, 'Marks the picked course done.', 'Courses that need it may become takeable in later rounds.', 'Sets done[pick] to true.', 'Same role as placing a node in a topological order.', 'Recording a completed step.'),
    N(11, 'Appends the picked course to the plan.', 'All its prerequisites are already earlier in the plan.', 'push adds it at the end.', 'This is the moment the course\'s place is final.', 'Writing out the next step of a schedule.'),
    N(13, 'Returns the full plan.', 'All n courses are in it, each after everything it needs.', 'The array built round by round.', 'Nothing else is needed.', 'Handing back a computed schedule.'),
  ],
  complexity: { time: 'O(V² × E)', space: 'O(V)', reason: 'V rounds; each scans up to V courses and checks all E pairs for each candidate. Only the flags and the plan are stored.' },
  run({ n, prereq }, t) {
    const A = arrows(prereq);
    const done = new Array<boolean>(n).fill(false);
    const order: number[] = [];
    let cur: number | null = null;
    const pic = () => dv(n, A, { current: cur, settled: order, frontier: order, frontierLabel: 'Plan so far', dist: Array.from({ length: n }, (_, i) => (done[i] ? order.indexOf(i) + 1 : null)) });
    t.emit('init', 2, `No course is done yet: ${S(n)} false flag(s).`, pic(), [['done', 'all false']]);
    t.emit('init', 3, 'The plan starts empty.', pic(), [['order', '[]']]);
    for (;;) {
      cur = null;
      t.emit('loop', 4, order.length < n ? `${S(order.length)} of ${S(n)} course(s) planned: start another round.` : `All ${S(n)} course(s) are planned.`, pic(), [['order', arr(order)]]);
      if (order.length >= n) break;
      let pick = -1;
      t.emit('init', 5, 'Nothing picked yet this round.', pic(), [['pick', -1]]);
      for (let c = 0; c < n && pick === -1; c++) {
        cur = c;
        t.emit('course', 6, `Look at course ${S(c)}.`, pic(), [['c', c]]);
        const missing = prereq.filter(([a, b]) => a === c && !done[b]).map(([, b]) => b);
        const ok = !done[c] && missing.length === 0;
        if (ok) pick = c;
        t.emit('check', 7, done[c] ? `Course ${S(c)} is already planned.` : ok ? `Every prerequisite of course ${S(c)} is done: pick it.` : `Course ${S(c)} still needs ${list(missing)}.`, pic(), [['pick', pick]]);
      }
      cur = pick === -1 ? null : pick;
      t.emit('found', 9, pick === -1 ? `No remaining course is takeable: they wait on each other. Return an empty plan.` : `Course ${S(pick)} was picked.`, pic(), [['pick', pick]]);
      if (pick === -1) return [];
      done[pick] = true;
      t.emit('take', 10, `Mark course ${S(pick)} done.`, pic(), [['done[pick]', true]]);
      order.push(pick);
      t.emit('push', 11, `Course ${S(pick)} is number ${S(order.length)} in the plan.`, pic(), [['order', arr(order)]]);
    }
    t.emit('return', 13, `The plan is ${list(order)}.`, pic(), [['order', arr(order)]]);
    return order;
  },
};

export const courseScheduleII: AlgorithmDef<CourseIn, number[]> = {
  id: 'course-schedule-ii',
  title: 'Course Schedule II',
  source: credit(58, 'Course Schedule II', 395, 'course-schedule-ii'),
  family: 'graph',
  catalogueIds: ['t0058'],
  ...courseInput,
  optimalName: "Kahn's algorithm with the smallest takeable course first",
  approaches: [cs2Brute],
  listing: `function solve({ n, prereq }) {
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [a, b] of prereq) {
    adj[b].push(a);
    indeg[a]++;
  }
  const ready = [];
  for (let c = 0; c < n; c++) {
    if (indeg[c] === 0) ready.push(c);
  }
  const order = [];
  while (ready.length > 0) {
    const c = Math.min(...ready);
    ready.splice(ready.indexOf(c), 1);
    order.push(c);
    for (const next of adj[c]) {
      indeg[next]--;
      if (indeg[next] === 0) ready.push(next);
    }
  }
  return order.length === n ? order : [];
}`,
  syntaxLines: [7, 11, 20, 21, 23],
  notes: [
    cs2Fn,
    N(2, 'Creates one empty list per course of the courses it unlocks.', 'When a course is taken, the courses that need it must be told.', 'Array.from with a function makes n separate arrays.', 'Scanning all pairs after each course (the brute force) costs O(E) every time.', 'Building "who depends on me" lists for a dependency graph.'),
    N(3, 'Creates a count per course of prerequisites not yet taken.', 'A course is takeable when its count is zero.', 'new Array(n).fill(0).', 'Rechecking every pair for every course is the slow alternative.', 'Counting unmet prerequisites per task.'),
    N(4, 'Walks the pairs [a, b]: course a needs course b.', 'Each pair is one arrow b → a.', 'Destructuring names the course a and its prerequisite b.', 'Here the direction matters: reading it backwards returns the plan reversed, which is wrong.', 'Reading prerequisite or dependency pairs.'),
    N(5, 'Records that taking b brings a closer.', 'The arrow runs from the prerequisite to the course that needs it.', 'push onto adj[b].', 'Storing it the other way round would plan courses before their prerequisites.', 'Directed edges from a dependency to its dependant.'),
    N(6, 'Adds one to the number of prerequisites course a still needs.', 'a cannot be taken until this count drops to zero.', 'The ++ operator on indeg[a].', 'A list of missing prerequisites per course would cost more and is not needed.', 'Counting incoming dependencies.'),
    N(8, 'Starts the list of takeable courses empty.', 'It holds every course whose prerequisites are all taken.', 'An array used as a pool of candidates.', 'A min-heap would make the smallest-first pick O(log V); a plain queue gives some other valid plan.', 'The pool of jobs that can start right now.'),
    N(9, 'Looks at every course once.', 'Courses with no prerequisites can be taken first.', 'c runs from 0 to n − 1.', 'Same seeding step as every use of Kahn\'s algorithm.', 'Finding the starting points of a plan.'),
    N(10, 'Adds the course to the takeable list if it needs nothing.', 'A count of zero means every prerequisite is met.', 'Compares the count with 0 and pushes the course.', 'Other courses join when their last prerequisite is taken.', 'Seeding a work pool with independent jobs.'),
    N(12, 'Starts the plan empty.', 'Courses are appended as they are taken.', 'An array literal.', 'Its final length also tells whether every course made it in.', 'Writing out a schedule as it is decided.'),
    N(13, 'Repeats while some course is takeable.', 'When the list empties, either everything is planned or the rest wait on each other.', 'The length is checked before each round.', 'No full sweep is needed: only newly freed courses join.', 'The main loop of Kahn\'s algorithm.'),
    N(14, 'Picks the smallest takeable course.', 'Several plans can be valid; always taking the smallest gives one fixed, checkable plan.', 'Math.min over the spread list.', 'The original accepts any valid plan, so taking the oldest from a queue is also accepted there.', 'Choosing the next job by a fixed priority.'),
    N(15, 'Removes the picked course from the takeable list.', 'It must not be taken twice.', 'indexOf finds its slot and splice removes that one element.', 'A heap would remove the minimum in O(log V).', 'Taking one item out of a candidate pool.'),
    N(16, 'Appends the picked course to the plan.', 'Every course it needs is already earlier in the plan.', 'push adds it at the end.', 'This is the moment the course\'s place becomes final.', 'Committing the next step of a plan.'),
    N(17, 'Walks the courses that needed this one.', 'Each of them has one prerequisite fewer to wait for.', 'for...of over adj[c].', 'Scanning every pair instead would cost O(E) per course.', 'Notifying dependants that a job finished.'),
    N(18, 'Takes one off that course\'s missing count.', 'Course c, one of its prerequisites, is now taken.', 'The -- operator on indeg[next].', 'Removing the pair from a list would be slower.', 'Ticking off a met prerequisite.'),
    N(19, 'Adds that course to the takeable list once it needs nothing more.', 'All its prerequisites are now in the plan.', 'Compares the count with 0 and pushes it.', 'Checking right after the decrement adds each course exactly once.', 'Releasing a job when its last dependency finishes.'),
    N(22, 'Returns the plan if it holds every course, otherwise an empty list.', 'Courses on a loop of prerequisites never become takeable, so a short plan means "impossible".', 'A conditional expression compares the plan length with n.', 'Returning the partial plan would hide the fact that some courses can never be taken.', 'Reporting failure of a dependency plan in a fixed shape.'),
  ],
  complexity: { time: 'O(V² + E)', space: 'O(V + E)', reason: 'Each pair is read once and each arrow is followed once. Each of the V picks scans the takeable list for its smallest course; a min-heap makes it O((V + E) log V), and a plain queue (any valid plan) makes the whole thing O(V + E).' },
  run({ n, prereq }, t) {
    const A = arrows(prereq);
    const adj: number[][] = Array.from({ length: n }, () => []);
    const indeg = new Array<number>(n).fill(0);
    const ready: number[] = [];
    const order: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => dv(n, A, { current: cur, settled: order, frontier: ready, frontierLabel: 'Takeable now', dist: indeg.map((d, i) => (order.includes(i) ? null : d)), edge });
    t.emit('adj', 2, `Make ${S(n)} empty "unlocks" list(s), one per course.`, pic(), []);
    t.emit('indeg', 3, 'Every count of missing prerequisites starts at 0 (the numbers on the courses).', pic(), [['indeg', arr(indeg)]]);
    for (const [a, b] of prereq) {
      edge = [b, a];
      t.emit('pair', 4, `Pair ${S(a)}-${S(b)}: course ${S(a)} needs course ${S(b)} first.`, pic(), [['a', a], ['b', b]]);
      adj[b]?.push(a);
      t.emit('push', 5, `Add ${S(a)} to the list of courses that ${S(b)} brings closer.`, pic(), [['adj', adj.map((l) => arr(l)).join(' ')]]);
      indeg[a] = (indeg[a] ?? 0) + 1;
      t.emit('indeg', 6, `Course ${S(a)} now waits for ${S(indeg[a])} course(s).`, pic(), [['indeg', arr(indeg)]]);
    }
    edge = null;
    if (prereq.length === 0) t.emit('pair', 4, 'There are no prerequisites: every course is takeable at once.', pic(), []);
    t.emit('init', 8, 'The takeable list starts empty.', pic(), [['ready', '[]']]);
    for (let c = 0; c < n; c++) {
      cur = c;
      t.emit('scan', 9, `Check course ${S(c)}.`, pic(), [['c', c]]);
      if (indeg[c] === 0) ready.push(c);
      t.emit('seed', 10, indeg[c] === 0 ? `Course ${S(c)} needs nothing: it is takeable now.` : `Course ${S(c)} waits for ${S(indeg[c])} course(s).`, pic(), [['ready', arr(ready)]]);
    }
    cur = null;
    t.emit('init', 12, 'The plan starts empty.', pic(), [['order', '[]']]);
    for (;;) {
      t.emit('loop', 13, ready.length > 0 ? `${S(ready.length)} course(s) takeable: ${list(ready)}.` : 'No course is takeable any more.', pic(), [['ready', arr(ready)]]);
      if (ready.length === 0) break;
      const c = Math.min(...ready);
      cur = c;
      t.emit('pick', 14, ready.length > 1 ? `Several courses are takeable; the smallest is ${S(c)}.` : `Only course ${S(c)} is takeable, so it is picked.`, pic(), [['c', c]]);
      ready.splice(ready.indexOf(c), 1);
      t.emit('remove', 15, `Take course ${S(c)} out of the takeable list.`, pic(), [['ready', arr(ready)]]);
      order.push(c);
      t.emit('place', 16, `Course ${S(c)} is number ${S(order.length)} in the plan.`, pic(), [['order', arr(order)]]);
      for (const next of adj[c] ?? []) {
        edge = [c, next];
        t.emit('unlock', 17, `Course ${S(next)} needed course ${S(c)}.`, pic(), [['next', next]]);
        indeg[next] = (indeg[next] ?? 0) - 1;
        t.emit('indeg', 18, `Course ${S(next)} now waits for ${S(indeg[next])} course(s).`, pic(), [['indeg[next]', indeg[next]]]);
        if (indeg[next] === 0) ready.push(next);
        t.emit('release', 19, indeg[next] === 0 ? `Course ${S(next)} needs nothing more: it becomes takeable.` : `Course ${S(next)} still has a prerequisite to wait for.`, pic(), [['ready', arr(ready)]]);
      }
      edge = null;
    }
    cur = null;
    const ok = order.length === n;
    t.emit('return', 22, ok ? `All ${S(n)} course(s) are planned: ${list(order)}.` : `Only ${S(order.length)} of ${S(n)} course(s) could be planned; the rest wait on each other, so the answer is an empty plan.`, pic(), [['result', ok ? arr(order) : '[]']]);
    return ok ? order : [];
  },
  oracle: ({ n, prereq }) => smallestOrder(n, arrows(prereq)) ?? [],
  format: (o) => (o.length === 0 ? '[] (impossible)' : o.join(' ')),
  teaching: {
    statement: 'There are n courses numbered 0 to n − 1. Each pair a-b says course a can only be taken after course b. Give an order in which all the courses can be taken, or an empty list if that is impossible. When several courses could be taken next, Odyssey asks for the smallest one first, so the answer is one fixed order.',
    inputFormat: 'n (1 to 8), then the prerequisite pairs like 2-0, 3-2, where a-b means "a needs b first". No course needs itself and no pair repeats.',
    outputFormat: 'The course numbers in the order they are taken, separated by spaces, or "[] (impossible)". (The original accepts any valid order; Odyssey prints the smallest-first one so every approach can be compared exactly.)',
    intuition: 'This is Course Schedule I with the plan written down. Draw an arrow from each prerequisite to the course that needs it; a valid plan is a topological order of that graph. Take whatever needs nothing, cross it off, and see which courses that frees up.',
    bruteForce: 'One course per round: scan the courses from 0 upwards and take the first that is not done and whose prerequisites (found by checking every pair) are all done. If a round finds nothing, return an empty list. O(V² × E).',
    optimal: "Kahn's algorithm: count each course's missing prerequisites, keep a list of takeable courses, and repeatedly take the smallest, append it to the plan, and decrement the courses it unlocks. If the plan ends shorter than n, some courses are stuck on a loop: return []. O(V² + E) here; O(V + E) with a plain queue when any valid plan will do.",
    edgeCases: ['No prerequisites: the plan is simply 0, 1, 2, ….', 'A single course: the plan is just 0.', 'A loop anywhere makes the whole answer empty, even if most courses could be planned.', 'A course that needs two others appears only after both of them.'],
    mistakes: ['Reading a-b as "b needs a", which writes the plan backwards.', 'Returning the partial plan when some courses are stuck, instead of an empty list.', 'Comparing against a different but equally valid order and calling it wrong.', 'Adding a course to the takeable list each time its count drops instead of only when it reaches zero.'],
    hints: ['How is this different from Course Schedule I?', 'Which courses can go first?', 'How can you tell at the end that some courses never became takeable?'],
    interview: "Point out it is topological sorting, confirm the pair direction and whether any valid order is accepted. Give Kahn's algorithm in O(V + E) with the empty-list check for cycles; mention the DFS reverse-finish-order version and a min-heap if the smallest order is required.",
  },
  examples: [
    { name: 'Two choices on the way', raw: { n: '5', prereq: '3-1, 1-0, 4-0, 2-4, 3-2' }, why: 'After course 0, both 1 and 4 become takeable and 1 goes first; course 3 must wait for both 1 and 2. Plan 0 1 4 2 3.' },
    { name: 'Stuck after two courses', raw: { n: '4', prereq: '1-0, 2-3, 3-2' }, why: 'Courses 0 and 1 can be taken, but 2 and 3 need each other, so the answer is an empty plan.' },
    { name: 'No prerequisites', raw: { n: '3', prereq: '' }, why: 'Every course is takeable at the start; the smallest-first rule gives 0 1 2.' },
    { name: 'Single course', raw: { n: '1', prereq: '' }, why: 'The smallest case: the plan is just 0.' },
  ],
  generate: randomCourses,
};

// ───────────────────────────── 396 Alien Dictionary ─────────────────────────────

interface AlienIn {
  readonly words: string[];
  readonly k: number;
}

const letter = (c: number) => String.fromCharCode(97 + c);
const alienInput = {
  fields: [
    { name: 'words', label: 'Dictionary words', hint: 'The words in the alien dictionary\'s order, separated by spaces, commas or new lines. Lowercase, 1 to 6 letters each, up to 8 words.', multiline: true },
    { name: 'k', label: 'Letters in the alphabet', hint: 'The alphabet is the first k letters: a, b, c, …. 1 to 8.' },
  ],
  limits: '1–8 words of 1–6 lowercase letters, alphabet of the first 1–8 letters. (The original allows 300 words of up to 50 letters and all 26 letters; this size keeps every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<AlienIn> {
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    const words = (raw['words'] ?? '').split(/[\s,]+/).filter((w) => w.length > 0);
    if (words.length === 0) return err('words', 'Enter at least one word.');
    if (words.length > 8) return err('words', `${S(words.length)} words is over the limit of 8.`);
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('words', `"${w}" may only contain lowercase letters.`);
      if (w.length > 6) return err('words', `"${w}" is longer than 6 letters.`);
      const bad = [...w].find((ch) => ch.charCodeAt(0) - 97 >= k.input);
      if (bad !== undefined) return err('words', `"${w}" uses "${bad}", which is not among the first ${S(k.input)} letter(s) (a to ${letter(k.input - 1)}).`);
    }
    return { ok: true, input: { words, k: k.input } };
  },
};

/** Words in the order a letter ranking says, as raw text (sometimes deliberately broken). */
function randomAlien(rand: () => number): { words: string; k: string } {
  const k = randInt(rand, 1, 8);
  const rank = Array.from({ length: k }, (_, i) => i);
  for (let i = k - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = rank[i] ?? 0;
    rank[i] = rank[j] ?? 0;
    rank[j] = a;
  }
  const count = randInt(rand, 1, 7);
  const words = Array.from({ length: count }, () => Array.from({ length: randInt(rand, 1, 4) }, () => letter(randInt(rand, 0, k - 1))).join(''));
  const cmp = (s: string, t: string) => {
    for (let i = 0; i < Math.min(s.length, t.length); i++) {
      const d = (rank[s.charCodeAt(i) - 97] ?? 0) - (rank[t.charCodeAt(i) - 97] ?? 0);
      if (d !== 0) return d;
    }
    return s.length - t.length;
  };
  words.sort(cmp);
  const roll = rand();
  if (roll < 0.2 && words.length >= 2) {
    const i = randInt(rand, 0, words.length - 2);
    const a = words[i] ?? '';
    words[i] = words[i + 1] ?? '';
    words[i + 1] = a;
  } else if (roll < 0.3) {
    const i = randInt(rand, 0, words.length - 1);
    const w = words[i] ?? '';
    if (w.length >= 2) words.splice(i + 1, 0, w.slice(0, randInt(rand, 1, w.length - 1)));
  }
  return { words: words.join(' '), k: S(k) };
}

const alienFn = N(1, 'Declares solve, which returns the alien alphabet in order, or an empty string if the words contradict themselves.', 'The playground and the tests call solve with the word list and the alphabet size.', 'Destructuring names words (in dictionary order) and k (the alphabet is the first k letters).', 'A string of letters is the natural shape for an alphabet; "" marks "no valid order", as in the original.', 'Recovering a hidden ordering from examples sorted by it.');

const alienBrute: Approach<AlienIn, string> = {
  key: 'brute',
  name: 'Compare every pair of words, then rescan the rules for each letter',
  idea: 'Compare every pair of words, not only neighbours: in a sorted list every earlier word must come before every later one, so each pair can give a rule "x before y". Then build the alphabet one letter per round, taking the smallest letter that no unplaced letter must precede, rescanning all the rules each time. O(N² × L) for the rules and O(K² × R) for the order (R rules).',
  listing: `function solve({ words, k }) {
  const rules = [];
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const s = words[i];
      const t = words[j];
      let p = 0;
      while (p < s.length && p < t.length && s[p] === t[p]) p++;
      if (p < s.length && p < t.length) rules.push([s[p], t[p]]);
      else if (s.length > t.length) return '';
    }
  }
  const placed = new Set();
  let order = '';
  while (order.length < k) {
    let pick = '';
    for (let c = 0; c < k && pick === ''; c++) {
      const ch = String.fromCharCode(97 + c);
      if (placed.has(ch)) continue;
      if (rules.every(([x, y]) => y !== ch || placed.has(x))) pick = ch;
    }
    if (pick === '') return '';
    placed.add(pick);
    order += pick;
  }
  return order;
}`,
  syntaxLines: [11, 12, 21, 25, 27],
  notes: [
    alienFn,
    N(2, 'Starts the list of rules empty.', 'Each rule [x, y] will say "letter x comes before letter y".', 'An array of two-letter pairs.', 'A graph with in-degrees (the optimal approach) stores the same facts in a quicker form.', 'Collecting constraints before solving them.'),
    N(3, 'Picks every word as the earlier word of a pair.', 'In a sorted list, any earlier word must not come after any later word.', 'i runs over every index.', 'Neighbours alone carry all the information; every pair is the slow but obviously safe version.', 'Comparing all pairs of items.'),
    N(4, 'Picks every later word to compare with it.', 'Each pair can reveal one rule.', 'j starts after i, so each pair is compared once.', 'This doubles up rules that neighbours already imply, which is harmless.', 'The inner loop of an all-pairs comparison.'),
    N(5, 'Names the earlier word s.', 'Short names keep the comparison readable.', 'A plain read from the array.', 'Indexing words[i] everywhere would work but reads worse.', 'Naming the two items being compared.'),
    N(6, 'Names the later word t.', 's must not come after t in the alien order.', 'A plain read from the array.', 'Same reason as for s.', 'Naming the two items being compared.'),
    N(7, 'Starts comparing at the first letter.', 'Words are ordered by their first differing letter.', 'p is the position being compared.', 'A for loop with a break would do the same.', 'Comparing two strings position by position.'),
    N(8, 'Moves past the letters the two words share.', 'Equal letters say nothing about the order of the alphabet.', 'The loop stops at the first difference or at the end of the shorter word.', 'Comparing whole words with < would use the English order, which is exactly what is unknown.', 'Finding the longest common prefix of two strings.'),
    N(9, 'If the words differ at position p, records that s[p] comes before t[p].', 's is earlier, so its letter at the first difference must be earlier in the alphabet.', 'Pushes the pair of letters.', 'Letters after the first difference say nothing; only the first difference counts.', 'Turning a sorted example into an ordering rule.'),
    N(10, 'Otherwise one word is a prefix of the other; if the earlier one is longer, gives up.', 'A word always comes after its own prefix, in any alphabet, so this list cannot be sorted.', 'Returns "" straight away; equal words or a shorter earlier word are fine.', 'Ignoring this case would return an alphabet for an impossible dictionary.', 'Spotting input that no ordering can explain.'),
    N(13, 'Starts the set of placed letters empty.', 'A letter is placed once it has its spot in the alphabet.', 'A Set of letters, checked with has.', 'An array of flags indexed by letter works as well.', 'Tracking which items are already scheduled.'),
    N(14, 'Starts the alphabet empty.', 'Letters are appended one per round.', 'An empty string grown with +=.', 'An array joined at the end would also work.', 'Building an answer string step by step.'),
    N(15, 'Runs one round per letter until all k are placed.', 'Every letter of the alphabet must appear, even ones no rule mentions.', 'Compares the length with k before each round.', 'Stopping early would drop letters that have no rules.', 'Repeating a selection until a plan is complete.'),
    N(16, 'Starts this round with no letter picked.', 'The empty string means "nothing found yet".', 'A plain variable the scan may overwrite.', 'null would work too; "" keeps the type a string.', 'A "not found" marker for a search.'),
    N(17, 'Scans the letters from a upwards until one is picked.', 'The fixed rule is "smallest allowed letter first", so the first hit is the one.', 'The loop condition also stops as soon as pick is set.', 'Collecting every allowed letter and taking the smallest gives the same letter.', 'Finding the first item that passes a test.'),
    N(18, 'Turns the number c into its letter.', 'Rules and words are written in letters.', 'String.fromCharCode(97 + c): 97 is the code of a.', 'Keeping everything as numbers would need converting the words instead.', 'Mapping between letters and their positions.'),
    N(19, 'Skips a letter that is already placed.', 'Each letter appears once in the alphabet.', 'continue goes to the next letter.', 'Without it a free letter would be picked every round.', 'Skipping finished work.'),
    N(20, 'Picks the letter if every rule ending at it starts at a placed letter.', 'Then nothing that must come before it is still waiting.', 'every checks all the rules: either the rule is not about ch, or its x is placed.', 'Keeping a count of waiting rules per letter (in-degrees) avoids rescanning.', 'Checking every precondition of a step.'),
    N(22, 'Gives up if no letter could be picked.', 'Letters remain, but each must come after another remaining letter: the rules form a loop.', 'Returns "" straight away.', 'Returning the partial alphabet would hide the contradiction.', 'Reporting that a set of ordering rules is impossible.'),
    N(23, 'Marks the picked letter as placed.', 'Rules starting at it no longer hold anything back.', 'Set.add puts the letter in the set.', 'Same role as placing a node in a topological order.', 'Recording a completed step.'),
    N(24, 'Appends the picked letter to the alphabet.', 'Every letter that must precede it is already in the string.', 'String concatenation with +=.', 'This is the moment the letter\'s place is final.', 'Writing out the next item of an ordering.'),
    N(26, 'Returns the full alphabet.', 'All k letters are placed in an order that fits every rule.', 'The string built round by round.', 'Nothing else is needed.', 'Handing back a recovered ordering.'),
  ],
  complexity: { time: 'O(N² × L + K² × R)', space: 'O(K + R)', reason: 'Every pair of the N words is compared over up to L letters, giving up to R rules; then K rounds scan up to K letters and check all R rules for each.' },
  run({ words, k }, t) {
    const rules: Array<[string, string]> = [];
    const drawn = () => {
      const seen = new Set<string>();
      const out: Edge[] = [];
      for (const [x, y] of rules) {
        if (seen.has(x + y)) continue;
        seen.add(x + y);
        out.push([x.charCodeAt(0) - 97, y.charCodeAt(0) - 97]);
      }
      return out;
    };
    const placed = new Set<string>();
    let order = '';
    let cur: number | null = null;
    const pic = () => dv(k, drawn(), { current: cur, settled: [...placed].map((ch) => ch.charCodeAt(0) - 97), frontier: [...order], frontierLabel: 'Alphabet so far (node 0 is a, 1 is b, …)' });
    const showRules = () => rules.map(([x, y]) => `${x}<${y}`).join(' ');
    t.emit('init', 2, 'No rules yet. Node 0 stands for a, node 1 for b, and so on.', pic(), [['rules', '[]']]);
    for (let i = 0; i < words.length; i++) {
      t.emit('outer', 3, `Earlier word: "${words[i] ?? ''}" (word ${S(i + 1)}).`, pic(), [['i', i]]);
      for (let j = i + 1; j < words.length; j++) {
        t.emit('inner', 4, `Later word: "${words[j] ?? ''}" (word ${S(j + 1)}).`, pic(), [['j', j]]);
        const s = words[i] ?? '';
        t.emit('s', 5, `The earlier word s is "${s}".`, pic(), [['s', s]]);
        const w = words[j] ?? '';
        t.emit('t', 6, `The later word t is "${w}".`, pic(), [['t', w]]);
        let p = 0;
        t.emit('p', 7, 'Start comparing at position 0.', pic(), [['p', 0]]);
        while (p < s.length && p < w.length && s[p] === w[p]) p++;
        t.emit('prefix', 8, p === 0 ? 'The words differ at their very first letter.' : `The words share their first ${S(p)} letter(s), "${s.slice(0, p)}".`, pic(), [['p', p]]);
        if (p < s.length && p < w.length) {
          rules.push([s[p] ?? '', w[p] ?? '']);
          t.emit('rule', 9, `First difference: "${s[p] ?? ''}" in s, "${w[p] ?? ''}" in t. Rule: ${s[p] ?? ''} comes before ${w[p] ?? ''}.`, pic(), [['rules', showRules()]]);
        } else {
          t.emit('rule', 9, `One word is a prefix of the other, so this pair gives no rule.`, pic(), [['p', p]]);
          const broken = s.length > w.length;
          t.emit('check', 10, broken ? `"${s}" comes before its own prefix "${w}": no alphabet allows that. Return "".` : `"${s}" is not longer than "${w}", so the pair is in order.`, pic(), [['broken', broken]]);
          if (broken) return '';
        }
      }
    }
    t.emit('init', 13, 'No letter is placed yet.', pic(), [['placed', '{}']]);
    t.emit('init', 14, 'The alphabet starts empty.', pic(), [['order', '""']]);
    for (;;) {
      cur = null;
      t.emit('loop', 15, order.length < k ? `${S(order.length)} of ${S(k)} letter(s) placed: start another round.` : `All ${S(k)} letter(s) are placed.`, pic(), [['order', `"${order}"`]]);
      if (order.length >= k) break;
      let pick = '';
      t.emit('init', 16, 'No letter picked yet this round.', pic(), [['pick', '""']]);
      for (let c = 0; c < k && pick === ''; c++) {
        cur = c;
        t.emit('letter', 17, `Try letter number ${S(c)}.`, pic(), [['c', c]]);
        const ch = letter(c);
        t.emit('char', 18, `Letter number ${S(c)} is "${ch}".`, pic(), [['ch', ch]]);
        t.emit('skip', 19, placed.has(ch) ? `"${ch}" is already placed: skip it.` : `"${ch}" is not placed yet.`, pic(), [['placed', placed.has(ch)]]);
        if (placed.has(ch)) continue;
        const waits = rules.filter(([x, y]) => y === ch && !placed.has(x)).map(([x]) => x);
        if (waits.length === 0) pick = ch;
        t.emit('check', 20, waits.length === 0 ? `No unplaced letter must come before "${ch}": pick it.` : `"${ch}" must still wait for ${[...new Set(waits)].join(', ')}.`, pic(), [['pick', `"${pick}"`]]);
      }
      cur = pick === '' ? null : pick.charCodeAt(0) - 97;
      t.emit('found', 22, pick === '' ? 'Every remaining letter waits for another remaining letter: the rules loop. Return "".' : `"${pick}" was picked.`, pic(), [['pick', `"${pick}"`]]);
      if (pick === '') return '';
      placed.add(pick);
      t.emit('place', 23, `Mark "${pick}" as placed.`, pic(), [['placed', [...placed].join('')]]);
      order += pick;
      t.emit('append', 24, `The alphabet so far is "${order}".`, pic(), [['order', `"${order}"`]]);
    }
    t.emit('return', 26, `The alien alphabet is "${order}".`, pic(), [['order', `"${order}"`]]);
    return order;
  },
};

export const alienDictionary: AlgorithmDef<AlienIn, string> = {
  id: 'alien-dictionary',
  title: 'Alien Dictionary',
  source: credit(64, 'Alien Dictionary', 396, 'alient-dictionary'),
  family: 'graph',
  catalogueIds: ['t0064'],
  ...alienInput,
  optimalName: "Rules from neighbouring words, then Kahn's algorithm with the smallest letter first",
  approaches: [alienBrute],
  listing: `function solve({ words, k }) {
  const adj = Array.from({ length: k }, () => []);
  const indeg = new Array(k).fill(0);
  for (let i = 0; i + 1 < words.length; i++) {
    const s = words[i];
    const t = words[i + 1];
    let j = 0;
    while (j < s.length && j < t.length && s[j] === t[j]) j++;
    if (j === s.length || j === t.length) {
      if (s.length > t.length) return '';
      continue;
    }
    const u = s.charCodeAt(j) - 97;
    const v = t.charCodeAt(j) - 97;
    adj[u].push(v);
    indeg[v]++;
  }
  const ready = [];
  for (let c = 0; c < k; c++) {
    if (indeg[c] === 0) ready.push(c);
  }
  let order = '';
  while (ready.length > 0) {
    const u = Math.min(...ready);
    ready.splice(ready.indexOf(u), 1);
    order += String.fromCharCode(97 + u);
    for (const v of adj[u]) {
      indeg[v]--;
      if (indeg[v] === 0) ready.push(v);
    }
  }
  return order.length === k ? order : '';
}`,
  syntaxLines: [12, 17, 21, 30, 31, 33],
  notes: [
    alienFn,
    N(2, 'Creates one empty list per letter of the letters that must come after it.', 'The rules form a directed graph: an arrow x → y means x comes before y.', 'Array.from with a function makes k separate arrays; letter a is index 0.', 'A list of rule pairs rescanned every round is the brute force.', 'Turning ordering rules into a graph.'),
    N(3, 'Creates a count per letter of rules still holding it back.', 'A letter can be placed once nothing unplaced must come before it.', 'new Array(k).fill(0).', 'Rescanning every rule for every letter is the slow alternative.', 'Counting unmet ordering constraints per item.'),
    N(4, 'Compares each word with the next one only.', 'In a sorted list, neighbours already carry every rule; farther pairs only repeat what neighbours imply.', 'i stops one before the end so words[i + 1] exists.', 'Comparing all pairs (the brute force) costs O(N²) comparisons for no new information.', 'Checking that a list is sorted by looking at neighbours.'),
    N(5, 'Names the earlier word s.', 'Short names keep the comparison readable.', 'A plain read from the array.', 'Indexing words[i] everywhere would work but reads worse.', 'Naming the two items being compared.'),
    N(6, 'Names the next word t.', 's must not come after t in the alien order.', 'A plain read from the array.', 'Same reason as for s.', 'Naming the two items being compared.'),
    N(7, 'Starts comparing at the first letter.', 'Words are ordered by their first differing letter.', 'j is the position being compared.', 'A for loop with a break would do the same.', 'Comparing two strings position by position.'),
    N(8, 'Moves past the letters the two words share.', 'Equal letters say nothing about the alphabet.', 'Stops at the first difference or at the end of the shorter word.', 'Comparing with < would use the English order, which is what is unknown.', 'Finding the longest common prefix of two strings.'),
    N(9, 'Checks whether one word ran out before any difference.', 'Then one word is a prefix of the other and there is no rule to learn.', 'True when j reached the end of s or of t.', 'Reading s[j] here without the check would compare a letter with undefined.', 'Handling the prefix case of string comparison.'),
    N(10, 'Gives up if the earlier word is the longer one.', 'A word always comes after its own prefix in any alphabet, so the list cannot be sorted.', 'Returns "" straight away.', 'Skipping this check would return an alphabet for an impossible dictionary.', 'Rejecting input that no ordering can explain.'),
    N(11, 'Moves on to the next pair when the prefix case is fine.', 'A shorter earlier word, or two equal words, is in order and gives no rule.', 'continue skips the rest of the loop body.', 'An else branch around the next four lines would do the same.', 'Skipping items that add no information.'),
    N(13, 'Turns the earlier word\'s differing letter into a number.', 'Letters are the graph\'s nodes 0 to k − 1.', 'charCodeAt(j) − 97: a is 97, so a becomes 0.', 'A Map from letters to lists would avoid the arithmetic but cost more code.', 'Mapping characters to array indices.'),
    N(14, 'Turns the next word\'s differing letter into a number.', 'This letter must come after the one above.', 'The same arithmetic.', 'Same reason as above.', 'Mapping characters to array indices.'),
    N(15, 'Records the rule u → v.', 'Placing u will bring v closer to being placeable.', 'push onto adj[u]; a repeated rule is pushed again, which is harmless.', 'A Set per letter would drop repeats; then the counts must skip them too.', 'Adding an edge for a learned ordering rule.'),
    N(16, 'Adds one to the count of rules holding v back.', 'v cannot be placed until u is.', 'The ++ operator on indeg[v].', 'Counting each repeat keeps the count in step with the list on the line above.', 'Counting incoming constraints.'),
    N(18, 'Starts the list of placeable letters empty.', 'It holds every letter nothing unplaced must precede.', 'An array used as a pool of candidates.', 'A min-heap would make the smallest-first pick O(log K).', 'The pool of items that can go next.'),
    N(19, 'Looks at every letter of the alphabet once.', 'Every letter must appear, including letters no word mentions.', 'c runs from 0 to k − 1.', 'Looping only over letters seen in the words would drop the others.', 'Finding the starting points of an ordering.'),
    N(20, 'Adds the letter to the placeable list if no rule holds it back.', 'A count of zero means nothing must come before it.', 'Compares the count with 0 and pushes the letter.', 'Other letters join when their last rule is satisfied.', 'Seeding Kahn\'s algorithm.'),
    N(22, 'Starts the alphabet empty.', 'Letters are appended as they are placed.', 'An empty string grown with +=.', 'An array joined at the end would also work.', 'Building an answer string step by step.'),
    N(23, 'Repeats while some letter is placeable.', 'When the list empties, either all letters are placed or the rest are stuck in a loop.', 'The length is checked before each round.', 'Only newly freed letters join, so no full rescan is needed.', 'The main loop of Kahn\'s algorithm.'),
    N(24, 'Picks the smallest placeable letter.', 'Several alphabets can fit the words; always taking the smallest gives one fixed, checkable answer.', 'Math.min over the spread list.', 'The original accepts any fitting alphabet, so a plain queue is accepted there too.', 'Choosing the next item by a fixed priority.'),
    N(25, 'Removes the picked letter from the placeable list.', 'It must not be placed twice.', 'indexOf finds its slot and splice removes it.', 'A heap would remove the minimum in O(log K).', 'Taking one item out of a candidate pool.'),
    N(26, 'Appends the letter to the alphabet.', 'Every letter that must precede it is already there.', 'String.fromCharCode(97 + u) turns the number back into a letter.', 'Keeping numbers and converting at the end would also work.', 'Writing out the next item of an ordering.'),
    N(27, 'Walks the letters that must come after the placed one.', 'Each has one rule fewer holding it back.', 'for...of over adj[u].', 'Scanning every rule instead would cost O(R) per letter.', 'Notifying items that waited on this one.'),
    N(28, 'Takes one off that letter\'s count.', 'Its rule from u is now satisfied.', 'The -- operator on indeg[v].', 'Repeated rules were counted twice and are now decremented twice, so the count stays right.', 'Ticking off a met constraint.'),
    N(29, 'Adds that letter to the placeable list once nothing holds it back.', 'All letters that must precede it are placed.', 'Compares the count with 0 and pushes the letter.', 'Checking right after the decrement adds each letter exactly once.', 'Releasing an item when its last constraint is met.'),
    N(32, 'Returns the alphabet if it holds every letter, otherwise "".', 'Letters stuck on a loop of rules never become placeable, which means the words contradict themselves.', 'A conditional expression compares the length with k.', 'Returning the partial alphabet would hide the contradiction.', 'Reporting failure of an ordering in a fixed shape.'),
  ],
  complexity: { time: 'O(N × L + K² + R)', space: 'O(K + R)', reason: 'Each of the N − 1 neighbouring pairs is compared over up to L letters, giving at most N − 1 rules (R). Each rule is decremented once; each of the K picks scans the placeable list for its smallest letter (a heap makes that O(log K)).' },
  run({ words, k }, t) {
    const adj: number[][] = Array.from({ length: k }, () => []);
    const indeg = new Array<number>(k).fill(0);
    const ready: number[] = [];
    let order = '';
    let cur: number | null = null;
    let edge: Edge | null = null;
    const drawn = () => adj.flatMap((l, u) => [...new Set(l)].map((v) => [u, v] as Edge));
    const placed = () => [...order].map((ch) => ch.charCodeAt(0) - 97);
    const pic = () => dv(k, drawn(), { current: cur, settled: placed(), frontier: ready.map(letter), frontierLabel: 'Placeable letters (node 0 is a, 1 is b, …)', dist: indeg.map((d, i) => (order.includes(letter(i)) ? null : d)), edge });
    t.emit('adj', 2, `Make ${S(k)} empty lists, one per letter a to ${letter(k - 1)} (node 0 is a).`, pic(), []);
    t.emit('indeg', 3, 'Every letter starts with nothing holding it back (the numbers on the nodes).', pic(), [['indeg', arr(indeg)]]);
    if (words.length < 2) t.emit('pair', 4, 'There is only one word, so there is no pair to compare and no rule to learn.', pic(), []);
    for (let i = 0; i + 1 < words.length; i++) {
      edge = null;
      t.emit('pair', 4, `Compare word ${S(i + 1)} with word ${S(i + 2)}.`, pic(), [['i', i]]);
      const s = words[i] ?? '';
      t.emit('s', 5, `The earlier word s is "${s}".`, pic(), [['s', s]]);
      const w = words[i + 1] ?? '';
      t.emit('t', 6, `The later word t is "${w}".`, pic(), [['t', w]]);
      let j = 0;
      t.emit('j', 7, 'Start comparing at position 0.', pic(), [['j', 0]]);
      while (j < s.length && j < w.length && s[j] === w[j]) j++;
      t.emit('prefix', 8, j === 0 ? 'The words differ at their very first letter.' : `The words share their first ${S(j)} letter(s), "${s.slice(0, j)}".`, pic(), [['j', j]]);
      const ran = j === s.length || j === w.length;
      t.emit('ran', 9, ran ? 'One word ran out before any difference: one is a prefix of the other.' : `They differ at position ${S(j)}: "${s[j] ?? ''}" against "${w[j] ?? ''}".`, pic(), [['j', j]]);
      if (ran) {
        const broken = s.length > w.length;
        t.emit('check', 10, broken ? `"${s}" comes before its own prefix "${w}": no alphabet allows that. Return "".` : `"${s}" is not longer than "${w}", so this pair is in order.`, pic(), [['broken', broken]]);
        if (broken) return '';
        t.emit('skip', 11, 'No rule from this pair; move on.', pic(), []);
        continue;
      }
      const u = s.charCodeAt(j) - 97;
      t.emit('u', 13, `"${letter(u)}" is letter number ${S(u)}.`, pic(), [['u', u]]);
      const v = w.charCodeAt(j) - 97;
      t.emit('v', 14, `"${letter(v)}" is letter number ${S(v)}.`, pic(), [['v', v]]);
      adj[u]?.push(v);
      edge = [u, v];
      t.emit('rule', 15, `Rule: ${letter(u)} comes before ${letter(v)}.`, pic(), [['adj', adj.map((l) => arr(l.map(letter))).join(' ')]]);
      indeg[v] = (indeg[v] ?? 0) + 1;
      t.emit('indeg', 16, `"${letter(v)}" is now held back by ${S(indeg[v])} rule(s).`, pic(), [['indeg', arr(indeg)]]);
    }
    edge = null;
    t.emit('init', 18, 'The placeable list starts empty.', pic(), [['ready', '[]']]);
    for (let c = 0; c < k; c++) {
      cur = c;
      t.emit('scan', 19, `Check letter "${letter(c)}".`, pic(), [['c', c]]);
      if (indeg[c] === 0) ready.push(c);
      t.emit('seed', 20, indeg[c] === 0 ? `Nothing must come before "${letter(c)}": it is placeable.` : `"${letter(c)}" is held back by ${S(indeg[c])} rule(s).`, pic(), [['ready', arr(ready.map(letter))]]);
    }
    cur = null;
    t.emit('init', 22, 'The alphabet starts empty.', pic(), [['order', '""']]);
    for (;;) {
      t.emit('loop', 23, ready.length > 0 ? `Placeable: ${ready.map(letter).join(', ')}.` : 'No letter is placeable any more.', pic(), [['ready', arr(ready.map(letter))]]);
      if (ready.length === 0) break;
      const u = Math.min(...ready);
      cur = u;
      t.emit('pick', 24, ready.length > 1 ? `Several letters are placeable; the smallest is "${letter(u)}".` : `Only "${letter(u)}" is placeable, so it is picked.`, pic(), [['u', u]]);
      ready.splice(ready.indexOf(u), 1);
      t.emit('remove', 25, `Take "${letter(u)}" out of the placeable list.`, pic(), [['ready', arr(ready.map(letter))]]);
      order += letter(u);
      t.emit('append', 26, `The alphabet so far is "${order}".`, pic(), [['order', `"${order}"`]]);
      for (const v of adj[u] ?? []) {
        edge = [u, v];
        t.emit('next', 27, `Rule: "${letter(u)}" before "${letter(v)}".`, pic(), [['v', v]]);
        indeg[v] = (indeg[v] ?? 0) - 1;
        t.emit('indeg', 28, `"${letter(v)}" is now held back by ${S(indeg[v])} rule(s).`, pic(), [['indeg[v]', indeg[v]]]);
        if (indeg[v] === 0) ready.push(v);
        t.emit('release', 29, indeg[v] === 0 ? `Nothing holds "${letter(v)}" back any more: it becomes placeable.` : `"${letter(v)}" still waits for another letter.`, pic(), [['ready', arr(ready.map(letter))]]);
      }
      edge = null;
    }
    cur = null;
    const ok = order.length === k;
    t.emit('return', 32, ok ? `The alien alphabet is "${order}".` : `Only ${S(order.length)} of ${S(k)} letter(s) could be placed; the rest are stuck in a loop of rules. Return "".`, pic(), [['result', ok ? `"${order}"` : '""']]);
    return ok ? order : '';
  },
  oracle: ({ words, k }) => {
    // Try every alphabet in dictionary order and keep the first one that sorts the words.
    const perm = firstPermutation(k, (p, full) => {
      // Letters not placed yet rank after every placed one; at full length every letter is placed.
      const rank = new Array<number>(k).fill(k);
      p.forEach((x, i) => (rank[x] = i));
      if (!full) {
        // Prune: a neighbouring pair whose first difference puts an unplaced letter before a placed one.
        return words.every((w, i) => {
          if (i === 0) return true;
          const a = words[i - 1] ?? '';
          let j = 0;
          while (j < a.length && j < w.length && a[j] === w[j]) j++;
          if (j === a.length || j === w.length) return a.length <= w.length;
          const ra = rank[a.charCodeAt(j) - 97] ?? k;
          const rb = rank[w.charCodeAt(j) - 97] ?? k;
          return !(ra === k && rb < k);
        });
      }
      const key = (w: string) => [...w].map((ch) => rank[ch.charCodeAt(0) - 97] ?? 0);
      const le = (a: number[], b: number[]) => {
        for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return (a[i] ?? 0) < (b[i] ?? 0);
        return a.length <= b.length;
      };
      return words.every((w, i) => i === 0 || le(key(words[i - 1] ?? ''), key(w)));
    });
    return perm === null ? '' : perm.map(letter).join('');
  },
  format: (o) => (o === '' ? '"" (no alphabet fits these words)' : o),
  teaching: {
    statement: 'An alien language uses the first k letters of our alphabet, but in an unknown order. You are given its dictionary: a list of words sorted by that order. Work out the order of all k letters. If the words contradict every possible order, return an empty string. When several orders fit, Odyssey asks for the one that takes the alphabetically smallest letter whenever there is a choice.',
    inputFormat: 'The words in dictionary order (1 to 8 words, 1 to 6 lowercase letters each) and k (1 to 8). Every letter used must be among the first k.',
    outputFormat: 'The k letters in the alien order, or "" when no order fits. (The original accepts any order that fits; Odyssey prints the smallest-first one so every approach can be compared exactly.)',
    intuition: 'Compare two neighbouring words as a dictionary would: skip the letters they share; the first letters that differ tell you which comes first. Each such fact is an arrow between two letters, and the alphabet is a topological order of those arrows. A loop of arrows, or a word placed before its own prefix, means no order fits.',
    bruteForce: 'Compare every pair of words (not just neighbours) to collect rules, then build the alphabet one letter per round by rescanning all rules for the smallest letter nothing unplaced must precede. Correct, but O(N² × L) comparisons plus O(K² × R) rescanning.',
    optimal: "Compare only neighbouring words (each gives at most one rule), build a graph on the k letters with in-degrees, and run Kahn's algorithm, always taking the smallest placeable letter. Return \"\" if an earlier word is longer than a later word that is its prefix, or if fewer than k letters get placed (a loop). O(N × L + K² + R) here; a min-heap or a plain queue makes the ordering part near-linear.",
    edgeCases: ['A single word: no rules at all, so the alphabet is simply a, b, c, … in order.', 'A word followed by its own prefix, like "bca" then "bc": impossible, return "".', 'Letters that no rule mentions still belong in the answer, placed by the smallest-first rule.', 'Rules that form a loop, such as a before b and b before a: return "".'],
    mistakes: ['Learning a rule from every differing position instead of only the first one.', 'Leaving out letters that never appear in a rule.', 'Missing the prefix case, where a longer word before its prefix makes the dictionary invalid.', 'Comparing words that are not neighbours and thinking it adds information (it only repeats implied rules).'],
    hints: ['What does a real dictionary tell you when two neighbouring words differ for the first time?', 'Once you have rules like "x before y", which earlier problem orders things under such rules?', 'When is a word list impossible even before you look at letters?'],
    interview: "Explain the rule extraction (first difference between neighbours), state the prefix trap, then run Kahn's algorithm on the letter graph, returning \"\" on a loop. Ask whether letters not in any word must appear and whether any valid order is accepted. Mention O(total letters + K + rules).",
  },
  examples: [
    { name: 'One order fits', raw: { words: 'ca cd ad ab da bc', k: '4' }, why: 'The neighbours give c before a, a before d (twice) and d before b (twice), so the only alphabet is cadb.' },
    { name: 'Word before its own prefix', raw: { words: 'bca bc', k: '3' }, why: '"bca" cannot come before "bc" in any alphabet, so the answer is "".' },
    { name: 'Rules in a loop', raw: { words: 'ab ba aa', k: '3' }, why: 'The first pair says a before b, the second b before a. Only c can be placed, so the answer is "".' },
    { name: 'Free letters', raw: { words: 'd dc db', k: '4' }, why: '"d" is a prefix of "dc" (fine, no rule); "dc" before "db" says c before b. Letters a and d are free, so the smallest-first rule gives acbd.' },
    { name: 'Single word', raw: { words: 'a', k: '1' }, why: 'The smallest case: one letter, no rules, answer a.' },
  ],
  generate: randomAlien,
};
