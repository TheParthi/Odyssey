import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Edge = [number, number];

interface In {
  readonly n: number;
  readonly edges: Edge[];
}

const header = solveNote(
  'returns the number of edges on the longest directed path in the acyclic graph',
  'n, the number of vertices (numbered 1 to n), and edges, the directed edges as [u, v] pairs',
  'A plain function over an adjacency list; the graph is read once and never changed.',
  'Scheduling with dependencies: the longest chain of tasks that must run one after another.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const dist: Array<number | null> = Array.from({ length: n + 1 }, (): number | null => null);
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  let settled: number[] = [];
  let frontier: string[] = [];
  let frontierLabel = 'vertices ready (every edge into them done), first in line first';
  if (Array.isArray(v['dist'])) {
    (v['dist'] as unknown[]).forEach((x, k) => {
      if (k > 0 && typeof x === 'number') dist[k] = x;
    });
    current = typeof v['u'] === 'number' ? v['u'] : null;
    if (current !== null && typeof v['v'] === 'number') edge = [current, v['v']];
    const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const head = typeof v['head'] === 'number' ? v['head'] : 0;
    settled = queue.slice(0, head);
    frontier = queue.slice(head).map(S);
  } else {
    current = typeof v['node'] === 'number' ? v['node'] : typeof v['s'] === 'number' ? v['s'] : null;
    if (current !== null && typeof v['next'] === 'number') edge = [current, v['next']];
    if (current !== null && typeof v['best'] === 'number') dist[current] = v['best'];
    frontier = [`answer so far ${S(v['answer'] ?? 0)}`];
    frontierLabel = 'longest path found so far (the number is the best path out of the current vertex)';
  }
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.edges.map(([u, w]) => ({ u, v: w, w: 1 })),
    directed: true,
    current,
    settled,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges: [],
  };
}

/** True when the directed graph has no cycle (vertices that can be peeled off with no incoming edge). */
function acyclic(n: number, edges: ReadonlyArray<Edge>): boolean {
  const alive = new Set<number>(Array.from({ length: n }, (_, k): number => k + 1));
  let progress = true;
  while (progress) {
    progress = false;
    for (const x of [...alive]) {
      const hasIn = edges.some(([u, v]) => v === x && alive.has(u));
      if (!hasIn) {
        alive.delete(x);
        progress = true;
      }
    }
  }
  return alive.size === 0;
}

export const longestPathInDag = problem<In, number>({
  id: 'longest-path-in-dag',
  title: 'Longest Path in DAG',
  source: restCredit(1215, 'Longest Path in DAG', [tufPage('longest-path-in-dag', 'Longest Path in DAG')]),
  family: 'graph',
  catalogueIds: ['t1215'],
  fields: [
    { name: 'n', label: 'Vertices n', hint: 'A whole number from 2 to 7. Vertices are numbered 1 to n.' },
    { name: 'edges', label: 'Directed edges', hint: 'One edge per line as "u v", meaning u → v, with u and v from 1 to n. 0 to 10 edges, and they must not form a cycle.', multiline: true },
  ],
  limits: '2–7 vertices and 0–10 directed edges with no cycle. (The original allows up to 10⁵ vertices; a small graph keeps every path and every step visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, 7);
    if (!n.ok) return n;
    const ls = lines(raw['edges']);
    if (ls.length > 10) return err('edges', `${S(ls.length)} edges is over the limit of 10.`);
    const edges: Edge[] = [];
    for (const [i, line] of ls.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('edges', `Line ${S(i + 1)} ("${line}") should be "u v": two whole numbers.`);
      const u = Number(parts[0]);
      const v = Number(parts[1]);
      if (u < 1 || u > n.input || v < 1 || v > n.input) return err('edges', `Line ${S(i + 1)}: vertices are numbered 1 to ${S(n.input)}.`);
      if (u === v) return err('edges', `Line ${S(i + 1)}: an edge from ${S(u)} to itself is a cycle, and the graph must be acyclic.`);
      edges.push([u, v]);
    }
    if (!acyclic(n.input, edges)) return err('edges', 'These edges form a cycle, so the graph is not a DAG and a longest path would be endless.');
    return { ok: true, input: { n: n.input, edges } };
  },
  oracle({ n, edges }) {
    const len: number[] = new Array<number>(n + 1).fill(0);
    for (let round = 0; round < n; round++) {
      for (const [u, v] of edges) if (len[u]! + 1 > len[v]!) len[v] = len[u]! + 1;
    }
    return Math.max(0, ...len);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every path from every vertex',
    idea: 'From each vertex, follow every outgoing edge recursively and keep the longest route found. Without remembering answers, a vertex reached by many routes is explored again each time, so the work grows with the number of paths, which can be exponential.',
    watch: ['s', 'node', 'next', 'best', 'answer'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
  }
  function longestFrom(node) {
    let best = 0;
    for (const next of adj[node]) {
      best = Math.max(best, 1 + longestFrom(next));
    }
    return best;
  }
  let answer = 0;
  for (let s = 1; s <= n; s++) {
    answer = Math.max(answer, longestFrom(s));
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of out-neighbours for every vertex.', 'Walking a path needs the edges leaving each vertex quickly.', 'Index 0 is unused, so vertex k sits at index k.', 'Scanning the whole edge list at every step works but is slower.', 'Building an adjacency list from an edge list.'),
      N(3, 'Reads the edges one at a time.', 'Each edge u → v must be recorded once.', 'Destructuring splits each pair into u and v.', 'An index loop over edges reads the same pairs.', 'Loading a graph.'),
      N(4, 'Records that v can be reached from u in one step.', 'Edges are directed, so only u\'s list gains v.', 'push adds v to the end of adj[u].', 'Adding u to adj[v] as well would make the graph undirected, which is wrong.', 'Storing a directed edge.'),
      N(6, 'Enters longestFrom: the longest path starting at node.', 'The longest path overall starts somewhere, so every start is tried.', 'It calls itself for each out-neighbour, going deeper along paths.', 'Memoizing the answer per vertex removes the repeats.', 'Recursive search over all paths of a DAG.'),
      N(7, 'Starts with a path of length 0: staying at node.', 'A vertex with no outgoing edge ends every path at once.', 'best only grows as longer routes are found.', 'Starting at -1 would wrongly penalize sink vertices.', 'The base case of a longest-path recursion.'),
      N(8, 'Tries every edge leaving node.', 'The longest route may leave by any of them.', 'next walks through adj[node] in the order the edges were given.', 'Only the best edge matters, but finding it means trying all.', 'Branching over choices in a search.'),
      N(9, 'Keeps the longer of the best so far and going through next.', 'Going through next adds one edge to the longest path from next.', 'The recursive call returns that longest path; Math.max keeps the winner.', 'No cycle exists, so the recursion always ends.', 'Combining child results in a recursion.'),
      N(11, 'Returns the longest path out of node.', 'The caller adds one edge to it, or compares it with other starts.', 'best holds the maximum over all outgoing edges.', 'Storing it in a table here is exactly the memoized version.', 'Returning a subproblem\'s answer.'),
      N(13, 'Starts the overall answer at 0.', 'With no edges at all, the longest path has length 0.', 'It will hold the best over every start vertex.', 'Starting from the first start\'s result is equivalent.', 'Tracking a maximum.'),
      N(14, 'Tries every vertex as a starting point.', 'The longest path may start at any vertex, even in another component.', 's runs over 1 to n, so disconnected parts are covered too.', 'Starting only at vertices with no incoming edge would be enough.', 'Searching from every vertex of a graph.'),
      N(15, 'Keeps the longest path seen from any start.', 'The answer is the best over all starting vertices.', 'Math.max compares the new start\'s result with the answer.', 'Collecting all results and taking the max at the end also works.', 'Tracking a maximum.'),
      N(17, 'Returns the length, in edges, of the longest path.', 'That number is what the task asks for.', 'answer is the best over every start.', 'Returning the path itself would need parent links.', 'Finishing a search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n + m)', reason: 'Every path is walked separately, and a DAG can have exponentially many; the recursion depth is at most n and the lists hold m edges.' },
  },
  optimal: {
    name: 'Topological order with a running length per vertex',
    idea: 'Process vertices in topological order (Kahn: a vertex is ready once all edges into it are done). dist[v] is the longest path ending at v; when u is processed its value is final, so each edge u → v offers dist[u] + 1 to v. The answer is the largest dist.',
    watch: ['u', 'v', 'head', 'queue', 'dist', 'indeg', 'answer'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  const indeg = new Array(n + 1).fill(0);
  for (const [u, v] of edges) {
    adj[u].push(v);
    indeg[v] += 1;
  }
  const dist = new Array(n + 1).fill(0);
  const queue = [];
  for (let s = 1; s <= n; s++) {
    if (indeg[s] === 0) {
      queue.push(s);
    }
  }
  let head = 0;
  let answer = 0;
  while (head < queue.length) {
    const u = queue[head];
    head += 1;
    answer = Math.max(answer, dist[u]);
    for (const v of adj[u]) {
      dist[v] = Math.max(dist[v], dist[u] + 1);
      indeg[v] -= 1;
      if (indeg[v] === 0) {
        queue.push(v);
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of out-neighbours for every vertex.', 'Processing a vertex means visiting the edges that leave it.', 'Index 0 is unused, so vertex k sits at index k.', 'An adjacency matrix would cost n² space for few edges.', 'Building an adjacency list from an edge list.'),
      N(3, 'Makes an in-degree counter for every vertex, all zero.', 'A vertex is ready only when no unprocessed edge points into it.', 'indeg[v] will count the edges u → v not yet processed.', 'Recounting incoming edges each time would cost far more.', 'Kahn\'s algorithm for topological order.'),
      N(4, 'Reads the edges one at a time.', 'Each edge must be stored and counted.', 'Destructuring splits each pair into u and v.', 'An index loop over edges reads the same pairs.', 'Loading a graph.'),
      N(5, 'Records that v can be reached from u in one step.', 'Edges are directed, so only u\'s list gains v.', 'push adds v to the end of adj[u].', 'Storing reversed edges would compute longest paths backwards instead.', 'Storing a directed edge.'),
      N(6, 'Counts one more edge coming into v.', 'v must wait until u is processed.', 'indeg[v] goes up by one per incoming edge.', 'A duplicated edge is counted twice and released twice, which is consistent.', 'Counting in-degrees.'),
      N(8, 'Sets the longest path ending at each vertex to 0.', 'Every vertex is a path of length 0 by itself.', 'dist[v] only grows as edges into v are processed.', 'Starting at minus infinity would suit a fixed single source instead.', 'Initialising a DP over a DAG.'),
      N(9, 'Makes the queue of vertices ready to be processed.', 'Vertices leave it in a valid topological order.', 'An array with a moving head index acts as the queue.', 'A stack also yields a valid order; any ready vertex will do.', 'Kahn\'s algorithm for topological order.'),
      N(10, 'Looks at every vertex once.', 'Sources, vertices with no incoming edge, are ready from the start.', 's runs over 1 to n, covering every component of the graph.', 'Collecting sources while reading edges would need a second pass anyway.', 'Seeding a topological sort.'),
      N(11, 'Checks whether vertex s has no incoming edge.', 'Only such a vertex can start the order.', 'indeg[s] === 0 means nothing must come before s.', 'Every DAG has at least one such vertex.', 'Finding the sources of a DAG.'),
      N(12, 'Puts the source in the queue.', 'It can be processed straight away.', 'push adds it to the back of the queue.', 'The order among sources does not affect the answer.', 'Seeding a topological sort.'),
      N(15, 'Sets the queue head to the first waiting vertex.', 'Vertices are taken from the front, in the order they became ready.', 'head moves forward instead of removing items, which costs O(1).', 'queue.shift() also works but can cost O(n) per call.', 'An array used as a queue.'),
      N(16, 'Starts the answer at 0.', 'With no edges at all, the longest path has length 0.', 'It will hold the largest dist seen.', 'Taking the max of dist at the end works equally.', 'Tracking a maximum.'),
      N(17, 'Repeats while some ready vertex is still waiting.', 'Every vertex enters the queue exactly once in a DAG.', 'head < queue.length means the queue is not empty.', 'A loop over a precomputed order is the same idea in two passes.', 'Driving Kahn\'s algorithm.'),
      N(18, 'Takes the next ready vertex u.', 'All edges into u are processed, so dist[u] is final.', 'queue[head] is the front of the queue.', 'Processing in any topological order gives the same dist values.', 'Dequeuing in a breadth-first style loop.'),
      N(19, 'Moves the head past u.', 'u is now being processed and must not be taken again.', 'Increasing head removes u from the front in O(1).', 'Shifting the array would cost more.', 'An array used as a queue.'),
      N(20, 'Updates the answer with the longest path ending at u.', 'The longest path ends at some vertex; dist[u] is final now.', 'Math.max keeps the larger of the two.', 'Checking all dist values after the loop is equivalent.', 'Tracking a maximum.'),
      N(21, 'Goes through every edge leaving u.', 'Each offers a longer path to its end vertex.', 'v walks through adj[u].', 'Pulling from in-neighbours instead needs reversed lists.', 'Relaxing edges in topological order.'),
      N(22, 'Extends the best path into v through u if it is longer.', 'A path ending at u plus the edge u → v is one longer.', 'dist[v] keeps the maximum over all edges into v.', 'Using min here would compute shortest paths instead.', 'DP relaxation on a DAG.'),
      N(23, 'Marks the edge u → v as done.', 'v becomes ready once all its incoming edges are done.', 'indeg[v] goes down by one.', 'A visited set alone could release v too early.', 'Kahn\'s algorithm for topological order.'),
      N(24, 'Checks whether v has no edges left coming in.', 'Only then is dist[v] final and v safe to process.', 'indeg[v] === 0 after the decrement.', 'Checking before decrementing would be off by one.', 'Detecting a newly ready vertex.'),
      N(25, 'Adds v to the back of the queue.', 'It is ready: all vertices before it are processed.', 'push appends it after the vertices already waiting.', 'A stack would process it sooner, also correctly.', 'Kahn\'s algorithm for topological order.'),
      N(29, 'Returns the length, in edges, of the longest path.', 'That number is what the task asks for.', 'answer is the largest dist over all vertices.', 'Returning the path itself would need parent links.', 'Finishing a DP over a DAG.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Every vertex enters the queue once and every edge is relaxed once; the lists and arrays hold n vertices and m edges.' },
  },
  teaching: {
    statement: 'A directed graph with no cycles has n vertices numbered 1 to n and a list of directed edges u → v. Find the length of the longest directed path, counted in edges. A single vertex is a path of length 0, so a graph with no edges has answer 0.',
    inputFormat: 'n: the number of vertices. edges: one "u v" pair per line for a directed edge u → v. The edges never form a cycle.',
    outputFormat: 'One whole number: the number of edges on the longest directed path.',
    intuition: 'In a DAG the vertices can be put in an order where every edge points forward. Walk them in that order: when a vertex is reached, every path into it has already been seen, so the longest path ending there is known, and each outgoing edge can extend it by one.',
    bruteForce: 'Recursively follow every path from every vertex and keep the longest: exponential in the worst case, because paths overlap and are rewalked.',
    optimal: 'Kahn\'s topological order with dist[v] = longest path ending at v, relaxed along each edge once: O(n + m). (Memoized DFS gives the same bound.)',
    edgeCases: ['No edges at all: every path is a single vertex, answer 0.', 'A disconnected graph: the longest path may lie in any component, so every vertex must be considered.', 'Several sources and sinks: paths can start anywhere with no incoming edge.', 'With up to 100,000 vertices, trying every path or a quadratic method is too slow; one pass per vertex and edge is needed.'],
    mistakes: ['Counting vertices instead of edges, giving an answer one too large.', 'Starting only from vertex 1, missing paths in other parts of the graph.', 'Running a shortest-path algorithm with negated weights on a general graph; it works here only because the graph is acyclic.', 'Using plain DFS without memoization, which repeats work exponentially.'],
    hints: ['If you knew the longest path ending at every in-neighbour of v, what is the longest path ending at v?', 'In which order must vertices be handled so those in-neighbour answers are ready?', 'How does Kahn\'s algorithm decide that a vertex is ready?'],
    interview: 'State that longest path is hard on general graphs but easy on a DAG because of topological order. Write Kahn\'s algorithm plus one DP array, give O(n + m), and mention the weighted follow-up: the same relaxation with dist[u] + w.',
  },
  examples: [
    {
      name: 'A diamond with a tail',
      raw: { n: '5', edges: '1 2\n1 3\n2 4\n3 4\n4 5\n2 5' },
      why: 'Two routes from 1 merge at 4; the longest path, 1 → 2 → 4 → 5 (or through 3), has 3 edges.',
    },
    { name: 'Disconnected chains', raw: { n: '6', edges: '5 6\n1 2\n2 3' }, why: 'Two separate parts: the chain 1 → 2 → 3 gives 2, beating 5 → 6.' },
    { name: 'No edges', raw: { n: '3', edges: '' }, why: 'Every vertex is a source and a sink, so the longest path has 0 edges.' },
    { name: 'Edges listed backwards', raw: { n: '4', edges: '3 4\n2 3\n1 2' }, why: 'A single chain given from its end: topological order, not input order, decides when each vertex is final. Answer 3.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 2 : randInt(rand, 2, 7);
    const order: number[] = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const tmp = order[k]!;
      order[k] = order[j]!;
      order[j] = tmp;
    }
    const m = randInt(rand, 0, Math.min(10, (n * (n - 1)) / 2));
    const out: string[] = [];
    for (let k = 0; k < m; k++) {
      const a = randInt(rand, 0, n - 2);
      const b = randInt(rand, a + 1, n - 1);
      out.push(`${S(order[a]!)} ${S(order[b]!)}`);
    }
    return { n: S(n), edges: out.join('\n') };
  },
});
