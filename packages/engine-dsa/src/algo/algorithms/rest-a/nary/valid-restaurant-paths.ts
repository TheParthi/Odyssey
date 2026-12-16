import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly m: number;
  readonly a: number[];
  readonly edges: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns how many leaves of the tree (rooted at vertex 0) can be reached from the root without passing more than m obstacle vertices in a row',
  'm (the longest allowed run of obstacles), a (1 marks an obstacle vertex) and edges (each [u, v], one tree edge)',
  'A plain function with an adjacency list; nothing here needs a class.',
  'Filtering root-to-leaf routes in a hierarchy by a "no long bad streak" rule: delivery routes, game maps, network paths.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function picture(v: Vars, input: In): Viz {
  const n = input.a.length;
  const obstacles = input.a.flatMap((x, k) => (x === 1 ? [k] : []));
  const stack = Array.isArray(v['stack']) ? (v['stack'] as unknown[]) : null;
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]) : [];
  const leaf = num(v['leaf']);
  const walk = num(v['v']);
  const u = num(v['u']);
  const current = leaf !== null && walk !== null && walk >= 0 ? walk : u ?? leaf;
  const frontier = stack !== null ? stack.map((e) => (Array.isArray(e) ? `${S(e[0])} (run ${S(e[2])})` : S(e))) : order.map(S);
  const label = `${stack !== null ? 'stack: vertex (obstacle run on arrival)' : 'BFS order from the root'}; obstacle vertices: ${obstacles.length > 0 ? obstacles.join(', ') : 'none'}`;
  return {
    kind: 'graph',
    n,
    edges: input.edges.map(([x, y]) => ({ u: x ?? 0, v: y ?? 0, w: 1 })),
    directed: false,
    current: current !== null && current >= 0 && current < n ? current : null,
    settled: stack !== null ? [] : order.filter((x): x is number => typeof x === 'number'),
    frontier,
    frontierLabel: label,
    dist: Array.from({ length: n }, () => null),
    edge: null,
    treeEdges: [],
  };
}

export const validRestaurantPaths = problem<In, number>({
  id: 'valid-restaurant-paths',
  title: 'Valid Restaurant Paths',
  source: restCredit(1120, 'Valid Restaurant Paths', [tufPage('valid-restaurant-paths', 'Valid Restaurant Paths')]),
  family: 'tree',
  catalogueIds: ['t1120', 't1261'],
  fields: [
    { name: 'm', label: 'Longest allowed obstacle run m', hint: 'A whole number from 1 to n (the number of vertices).' },
    { name: 'a', label: 'Obstacles a', hint: `2 to ${String(MAX_N)} values, each 0 or 1, separated by commas: a[k] = 1 means vertex k has an obstacle. Their count is n.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "u v" (vertices 0 to n - 1), together forming one tree.' },
  ],
  limits: `2–${String(MAX_N)} vertices numbered 0 to n - 1 with root 0, and exactly n - 1 edges forming a tree; 1 ≤ m ≤ n. (The original numbers vertices from 1 with root 1 and allows 100,000 of them; ${String(MAX_N)} keep the whole tree visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['a'], 'a', { min: 2, max: MAX_N, lo: 0, hi: 1 });
    if (!a.ok) return a;
    const n = a.input.length;
    const m = intValue(raw['m'], 'm', 1, MAX_N);
    if (!m.ok) return m;
    if (m.input > n) return err('m', `m can be at most n = ${S(n)}.`);
    const e = edgeList(raw['edges'], 'edges', n, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n - 1) return err('edges', `A tree on ${S(n)} vertices has exactly ${S(n - 1)} edges; ${S(e.input.length)} given.`);
    const parent = Array.from({ length: n }, (_, k) => k);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different vertices.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      parent[ru] = rv;
    }
    return { ok: true, input: { m: m.input, a: a.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ m, a, edges }) {
    const n = a.length;
    const near = (x: number): number[] => edges.flatMap(([p, q]) => (p === x ? [q ?? 0] : q === x ? [p ?? 0] : []));
    const pathTo = (from: number, to: number, came: number): number[] | null => {
      if (from === to) return [from];
      for (const next of near(from)) {
        if (next === came) continue;
        const rest = pathTo(next, to, from);
        if (rest !== null) return [from, ...rest];
      }
      return null;
    };
    let total = 0;
    for (let x = 1; x < n; x++) {
      if (near(x).length !== 1) continue;
      const path = pathTo(0, x, -1) ?? [];
      const runs = path.map((p) => a[p] ?? 0).join('').split('0');
      if (Math.max(...runs.map((s) => s.length)) <= m) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check each leaf by walking up to the root',
    idea: 'Find every vertex\'s parent with one breadth-first pass from the root. Then, for each leaf, climb parent by parent back to the root, measuring the longest unbroken run of obstacles on the way, and count the leaf if that run is at most m. Each climb can be as long as the tree is deep.',
    watch: ['n', 'adj', 'parent', 'order', 'k', 'u', 'v', 'leaf', 'run', 'worst', 'count'],
    listing: `function solve({ m, a, edges }) {
  const n = a.length;
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  for (let k = 0; k < order.length; k++) {
    const u = order[k];
    for (const v of adj[u]) {
      if (v !== parent[u]) {
        parent[v] = u;
        order.push(v);
      }
    }
  }
  let count = 0;
  for (let leaf = 1; leaf < n; leaf++) {
    if (adj[leaf].length !== 1) continue;
    let run = 0;
    let worst = 0;
    for (let v = leaf; v !== -1; v = parent[v]) {
      run = a[v] === 1 ? run + 1 : 0;
      worst = Math.max(worst, run);
    }
    if (worst <= m) count++;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices from the obstacle list.', 'Every vertex has exactly one entry in a, so its length is n.', 'A plain length lookup.', 'Passing n separately would allow it to disagree with a.', 'Deriving sizes from the data itself.'),
      N(3, 'Makes an empty neighbour list for every vertex.', 'The walks below need to find a vertex\'s neighbours quickly.', 'Array.from builds n separate empty arrays.', 'Scanning the edge list for every lookup costs O(n) each time.', 'Building an adjacency list for a tree or graph.'),
      N(4, 'Goes through the edges one at a time.', 'Each edge links two vertices that must know about each other.', 'Destructures each pair into u and v.', 'An index-based loop over edges does the same.', 'Loading an undirected edge list.'),
      N(5, 'Records v as a neighbour of u.', 'The edge can be walked from u to v.', 'Pushes v onto u\'s list.', 'A Set per vertex also works but is heavier for a tree.', 'Adding one direction of an undirected edge.'),
      N(6, 'Records u as a neighbour of v.', 'The tree is undirected, so the edge also goes from v to u.', 'Pushes u onto v\'s list.', 'Storing only one direction would hide half of the tree from the walks.', 'Adding the other direction of an undirected edge.'),
      N(8, 'Starts every parent as -1 (unknown).', 'The root keeps -1, which later marks the end of each climb.', 'An array of n entries filled with -1.', 'A Map from child to parent works too.', 'Preparing a parent array before a traversal.'),
      N(9, 'Starts the breadth-first order with the root, vertex 0.', 'Parents are assigned outward from the root.', 'An array used as a queue: new vertices are appended.', 'A recursive depth-first search assigns the same parents.', 'Seeding a BFS from the root.'),
      N(10, 'Walks through the order while it keeps growing.', 'Each vertex in the order hands its parent link to its children.', 'k is the read position; order.length grows as children are appended.', 'shift() on the array would be the textbook queue but costs O(n) per call.', 'A BFS with an index instead of dequeuing.'),
      N(11, 'Takes the next vertex u from the order.', 'Its children are about to be discovered.', 'Reads order[k], the next unexpanded vertex.', 'Reading and removing with shift() would change the indices.', 'Dequeuing in a BFS.'),
      N(12, 'Looks at every neighbour v of u.', 'In a tree, every neighbour except u\'s parent is one of its children.', 'Loops over u\'s adjacency list.', 'Keeping a visited array instead of comparing with the parent works for graphs too.', 'Expanding a vertex in a tree traversal.'),
      N(13, 'Skips the neighbour that is u\'s own parent.', 'Going back up would make the parent a child of its child.', 'Compares v with parent[u]; the root\'s parent is -1, which matches nothing.', 'A visited array does the same job without relying on the tree shape.', 'Avoiding the edge back to the parent.'),
      N(14, 'Records u as v\'s parent.', 'The climb from a leaf follows these links to the root.', 'A plain assignment into the parent array.', 'Recording depth too would allow other questions, like the path length.', 'Rooting a tree with parent links.'),
      N(15, 'Appends v to the order so its children are found later.', 'Every vertex must be expanded once.', 'push adds v at the end of the order.', 'Recursing into v immediately would be a depth-first version.', 'Enqueuing in a BFS.'),
      N(19, 'Starts the count of good leaves at 0.', 'Each leaf that passes the obstacle test adds one.', 'A plain counter.', 'Collecting the good leaves in a list would also let them be printed.', 'Counting items that pass a test.'),
      N(20, 'Visits every vertex except the root as a possible leaf.', 'The root is where the walk starts, so it is not a destination.', 'leaf runs from 1 to n - 1.', 'Including the root would wrongly count it when it has one neighbour.', 'Enumerating candidates one by one.'),
      N(21, 'Skips vertices that are not leaves.', 'Only leaves are destinations; a vertex with more than one neighbour has children.', 'A non-root vertex is a leaf exactly when it has one neighbour, its parent.', 'Counting children from the parent array is the same test.', 'Recognising leaves in an undirected tree.'),
      N(22, 'Starts the current obstacle run at 0 for this climb.', 'Nothing has been walked yet.', 'A plain counter reset per leaf.', 'Carrying runs from the root downward avoids redoing climbs (the optimal approach).', 'Resetting per-candidate state.'),
      N(23, 'Starts the worst run seen on this climb at 0.', 'The leaf is valid only if no run along its path exceeds m.', 'A running maximum.', 'Stopping as soon as the run passes m would save steps but needs a break.', 'Tracking the worst value along a path.'),
      N(24, 'Climbs from the leaf to the root, one parent at a time.', 'The climb visits exactly the vertices on the root-to-leaf path.', 'v follows parent[v] until it becomes -1 above the root.', 'Walking down from the root needs to know which child leads to the leaf.', 'Following parent pointers to the root.'),
      N(25, 'Extends the obstacle run, or resets it on a free vertex.', 'Only consecutive obstacles count; a free vertex breaks the streak.', 'run + 1 when a[v] is 1, otherwise 0.', 'Measuring runs from the leaf upwards gives the same lengths as from the root downwards.', 'Counting the current streak in a sequence.'),
      N(26, 'Keeps the longest run seen on this climb.', 'The leaf fails if any streak along the path is longer than m.', 'Math.max of worst and run.', 'Testing run > m and stopping early is an equivalent shortcut.', 'Tracking a maximum streak.'),
      N(28, 'Counts the leaf when its longest obstacle run is at most m.', 'Exactly these leaves can be reached without breaking the rule.', 'worst <= m adds one to count.', 'Using < m would refuse a run of exactly m, which is allowed.', 'Counting items that pass a test.'),
      N(30, 'Returns the number of reachable leaves.', 'Every leaf has been checked.', 'count holds the total.', 'Returning the list of leaves answers a bigger question.', 'The end of a count over candidates.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'The BFS is O(n); each leaf then climbs up to h vertices (h = tree height), which is O(n²) on a long path.' },
  },
  optimal: {
    name: 'One depth-first walk carrying the current obstacle run',
    idea: 'Walk down from the root with an explicit stack. Each entry carries the length of the obstacle streak on arrival. A vertex whose streak is already over m is abandoned with its whole subtree; a leaf that is reached is counted. Every vertex is handled at most once.',
    watch: ['n', 'adj', 'count', 'stack', 'u', 'from', 'run', 'v'],
    listing: `function solve({ m, a, edges }) {
  const n = a.length;
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  let count = 0;
  const stack = [[0, -1, a[0]]];
  while (stack.length > 0) {
    const [u, from, run] = stack.pop();
    if (run > m) continue;
    if (u !== 0 && adj[u].length === 1) count++;
    for (const v of adj[u]) {
      if (v !== from) {
        stack.push([v, u, a[v] === 1 ? run + 1 : 0]);
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices from the obstacle list.', 'a has one entry per vertex, so its length is n.', 'A plain length lookup.', 'Passing n separately could disagree with a.', 'Deriving sizes from the data itself.'),
      N(3, 'Makes an empty neighbour list for every vertex.', 'The walk needs each vertex\'s neighbours.', 'Array.from builds n separate empty arrays.', 'Searching the edge list on every visit costs O(n) each time.', 'Building an adjacency list.'),
      N(4, 'Goes through the edges one at a time.', 'Each edge must be known from both ends.', 'Destructures each pair into u and v.', 'An index-based loop does the same.', 'Loading an undirected edge list.'),
      N(5, 'Records v as a neighbour of u.', 'The walk may go from u to v.', 'Pushes v onto u\'s list.', 'A Set per vertex is heavier for a tree.', 'Adding one direction of an undirected edge.'),
      N(6, 'Records u as a neighbour of v.', 'The tree is undirected, so the edge also goes the other way.', 'Pushes u onto v\'s list.', 'Storing one direction only would cut the tree in half.', 'Adding the other direction of an undirected edge.'),
      N(8, 'Starts the count of good leaves at 0.', 'Each leaf the walk reaches adds one.', 'A plain counter.', 'Collecting the leaves in a list would allow printing them.', 'Counting during a traversal.'),
      N(9, 'Puts the root on the stack with no parent and its own obstacle as the starting run.', 'The root\'s obstacle, if any, already starts a streak.', 'Each entry is [vertex, parent, run on arrival]; the root\'s parent is -1.', 'A recursive function dfs(u, from, run) carries the same three values.', 'Seeding an iterative DFS.'),
      N(10, 'Keeps going while vertices wait on the stack.', 'Each waiting vertex still has to be checked and expanded.', 'The loop ends when the stack is empty.', 'A queue gives a breadth-first order with the same count.', 'The main loop of an iterative traversal.'),
      N(11, 'Takes the top entry: vertex u, its parent and the streak on arrival.', 'The streak decides whether u and everything below it can be reached.', 'pop removes the last pushed entry; destructuring names its three parts.', 'Storing the run in an array indexed by vertex is another way.', 'Popping state in a DFS.'),
      N(12, 'Abandons u when the streak is already longer than m.', 'Every path through u contains that streak, so no leaf below can be valid.', 'continue skips the rest of this pass, so u\'s children are never pushed.', 'Checking before pushing children saves a few pushes but splits the test in two places.', 'Pruning a subtree as soon as a rule is broken.'),
      N(13, 'Counts u when it is a leaf other than the root.', 'Reaching a leaf with every streak at most m is exactly a valid destination.', 'A non-root vertex with one neighbour (its parent) is a leaf.', 'Checking that no child was pushed is the same test after the loop.', 'Recognising leaves in an undirected tree.'),
      N(14, 'Looks at every neighbour v of u.', 'Each child of u is reached through one of these edges.', 'Loops over u\'s adjacency list.', 'A visited array instead of the parent check also works for graphs.', 'Expanding a vertex in a tree DFS.'),
      N(15, 'Skips the neighbour that u came from.', 'Going back up would loop forever between two vertices.', 'Compares v with from; the root\'s from is -1.', 'A visited array does the same without relying on the tree shape.', 'Avoiding the edge back to the parent.'),
      N(16, 'Pushes the child with its new streak.', 'An obstacle at v extends the streak by one; a free v resets it to 0.', 'Pushes [v, u, run + 1 or 0].', 'Recursing straight into v would use the call stack instead.', 'Carrying path state down a tree.'),
      N(20, 'Returns the number of reachable leaves.', 'The walk has visited every vertex it could reach.', 'count holds the total.', 'Returning the list of leaves answers a bigger question.', 'The end of a counting traversal.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each vertex is pushed and popped at most once and each edge is looked at twice; the adjacency list and stack hold O(n) entries.' },
  },
  teaching: {
    statement: 'A tree has n vertices, numbered 0 to n - 1, and is rooted at vertex 0. Some vertices hold an obstacle (a[k] = 1). The leaves of the tree (vertices other than the root with only one neighbour) are restaurants. You start at the root and walk down to a restaurant, but you refuse any route that passes through more than m obstacle vertices in a row. Count the restaurants you can reach.',
    inputFormat: 'm: the longest allowed run of consecutive obstacle vertices. a: one 0 or 1 per vertex. edges: n - 1 pairs "u v", forming a tree.',
    outputFormat: 'One number: how many leaves can be reached.',
    intuition: 'The streak of obstacles at a vertex depends only on its parent\'s streak and on whether the vertex itself is an obstacle. So one walk from the root can carry the streak downward, and any vertex where it passes m cuts off its whole subtree.',
    bruteForce: 'Root the tree with a BFS, then for every leaf climb parent links to the root measuring the longest streak: O(n · h), up to O(n²) on a long path.',
    optimal: 'One DFS from the root carrying the current streak, pruning when it exceeds m and counting leaves reached. O(n) time and memory.',
    edgeCases: ['The root itself is an obstacle: the streak starts at 1.', 'The root has a single neighbour: it is still not a restaurant.', 'A free vertex resets the streak, so long paths with spaced obstacles are fine.', 'With n up to 100,000 a recursive DFS can overflow the call stack; an explicit stack avoids it.'],
    mistakes: ['Counting all obstacles on the path instead of only consecutive ones.', 'Counting the root as a leaf when it has one neighbour.', 'Forgetting the root\'s own obstacle when starting the streak.'],
    hints: ['If you know the streak of obstacles at a parent, what is it at the child?', 'If a vertex already breaks the rule, what about everything below it?'],
    interview: 'Clarify what counts as a leaf and whether the limit is on consecutive obstacles or on the total. Then present the single DFS carrying the streak, and mention using an explicit stack for deep trees.',
  },
  examples: [
    { name: 'A streak blocks one subtree', raw: { m: '1', a: '1, 1, 0, 1, 0, 0, 1', edges: '0 1\n0 2\n1 3\n1 4\n2 5\n2 6' }, why: 'Root 0 and vertex 1 are two obstacles in a row, so leaves 3 and 4 are cut off; leaves 5 and 6 are fine: 2.' },
    { name: 'Smallest tree', raw: { m: '1', a: '0, 1', edges: '0 1' }, why: 'Two vertices: the root has one neighbour but is not a restaurant; vertex 1 is reachable: 1.' },
    { name: 'A free vertex resets the streak', raw: { m: '1', a: '1, 0, 1, 1, 1', edges: '0 1\n1 2\n2 3\n1 4' }, why: 'The free vertex 1 resets the root\'s streak; leaf 4 has a streak of 1, but leaf 3 is reached through obstacles 2 and 3 in a row, a streak of 2: 1.' },
    { name: 'Everything is an obstacle, m = n', raw: { m: '4', a: '1, 1, 1, 1', edges: '0 1\n0 2\n0 3' }, why: 'With m as large as n no streak can break the rule, so all three leaves count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const p = rand() < 0.5 ? 0.3 : 0.6;
    const a = Array.from({ length: n }, () => (rand() < p ? 1 : 0));
    const edges: string[] = [];
    for (let k = 1; k < n; k++) {
      const par = rand() < 0.4 ? k - 1 : randInt(rand, 0, k - 1);
      edges.push(rand() < 0.5 ? `${S(par)} ${S(k)}` : `${S(k)} ${S(par)}`);
    }
    const m = randInt(rand, 1, rand() < 0.7 ? Math.min(3, n) : n);
    return { m: S(m), a: a.join(', '), edges: edges.join('\n') };
  },
});
