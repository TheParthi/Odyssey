import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
  readonly good: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns, for every node, the best score (good nodes minus bad nodes) of a connected piece of the tree that contains it',
  'n (nodes 0 to n - 1), edges (each [a, b]) and good (1 = good node, 0 = bad node)',
  'Plain functions with an adjacency list; recursion follows the tree\'s shape directly.',
  'Choosing a connected region around each site that gains the most net value.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const pick = (k: string): unknown[] | null => (Array.isArray(v[k]) ? (v[k] as unknown[]) : null);
  const ans = pick('ans') ?? [];
  const down = pick('down') ?? [];
  const shown = ans.some((x) => typeof x === 'number' && x !== 0) ? ans : down;
  const dist = Array.from({ length: input.n }, (_, k): number | null => {
    const x = shown[k];
    return typeof x === 'number' && (shown === ans ? k < ans.length : true) ? x : null;
  });
  const x = num(v['x']);
  const y = num(v['y']);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: input.good.flatMap((g, k) => (g === 1 ? [k] : [])),
    frontier: input.good.map((g, k) => `${S(k)}:${g === 1 ? '+1' : '-1'}`),
    frontierLabel: 'node values (good +1, bad -1); numbers on nodes are scores so far',
    dist,
    edge: x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

export const maximumSubgraphScoreInATree = problem<In, number[]>({
  id: 'maximum-subgraph-score-in-a-tree',
  title: 'Maximum Subgraph Score in a Tree',
  source: restCredit(1342, 'Maximum Subgraph Score in a Tree', [tufPage('maximum-subgraph-score-in-a-tree', 'Maximum Subgraph Score in a Tree')]),
  family: 'tree',
  catalogueIds: ['t1342'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree.' },
    { name: 'good', label: 'Good flags', hint: 'n values, each 1 (good) or 0 (bad), separated by commas.' },
  ],
  limits: `2–${S(MAX_N)} nodes, n - 1 edges forming a tree, one 0/1 flag per node. (The original allows 100,000 nodes; eight keep every recursion visible and let the check try every node set.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
    const parent = Array.from({ length: n.input }, (_, k) => k);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different nodes.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      parent[ru] = rv;
    }
    const g = intList(raw['good'], 'good', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!g.ok) return g;
    if (g.input.length !== n.input) return err('good', `Give exactly one flag per node: ${S(n.input)} expected, ${S(g.input.length)} given.`);
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]), good: g.input } };
  },
  oracle({ n, edges, good }) {
    const best = Array.from({ length: n }, (): number => -Infinity);
    for (let mask = 1; mask < 1 << n; mask++) {
      const inSet = (k: number): boolean => ((mask >> k) & 1) === 1;
      const members = Array.from({ length: n }, (_, k) => k).filter(inSet);
      const reached = new Set<number>([members[0] ?? 0]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const [a, b] of edges) {
          const p = a ?? 0;
          const q = b ?? 0;
          if (inSet(p) && inSet(q) && reached.has(p) !== reached.has(q)) {
            reached.add(p);
            reached.add(q);
            grew = true;
          }
        }
      }
      if (reached.size !== members.length) continue;
      const score = members.reduce((s, k): number => s + ((good[k] ?? 0) === 1 ? 1 : -1), 0);
      for (const k of members) best[k] = Math.max(best[k] ?? -Infinity, score);
    }
    return best;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: treePic,
  brute: {
    name: 'Grow the best piece from every node',
    idea: 'Root the tree at each node r in turn. A node\'s best piece going downward is its own value plus every child\'s best piece that is worth more than nothing. That value at r itself is r\'s answer. n full tree walks make O(n²).',
    watch: ['adj', 'u', 'v', 'ans', 'r', 'x', 'from', 'score', 'y'],
    listing: `function solve({ n, edges, good }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  function grow(x, from) {
    let score = good[x] === 1 ? 1 : -1;
    for (const y of adj[x]) {
      if (y !== from) {
        score += Math.max(0, grow(y, x));
      }
    }
    return score;
  }
  const ans = [];
  for (let r = 0; r < n; r++) {
    ans.push(grow(r, -1));
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Every walk needs each node\'s neighbours.', 'Array.from with a factory makes n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u the walk can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge works in both directions.', 'push on the other end\'s list.', 'Leaving this out would hide half the tree from some roots.', 'Recording the other direction.'),
      N(7, 'Defines grow(x, from): the best score of a piece that contains x and stays below x.', '"Below" means away from from, the node the walk came from.', 'A recursive function; from = -1 marks the root of this walk.', 'An explicit stack avoids deep recursion on a 100,000-node path.', 'Tree DP written as a recursive walk.'),
      N(8, 'Starts score with x\'s own value: +1 if good, -1 if bad.', 'x must be in its own piece, whatever it costs.', 'A conditional on good[x].', 'Precomputing the ±1 values in an array works equally well.', 'Turning flags into signed weights.'),
      N(9, 'Visits each neighbour y of x.', 'Each neighbour other than the parent roots a branch below x.', 'for...of over x\'s neighbour list.', 'Scanning all edges for neighbours would be slower.', 'Expanding a node in a tree walk.'),
      N(10, 'Skips the node the walk came from.', 'Going back up would loop forever.', 'Compares y with from.', 'A visited array does the same job.', 'Avoiding the parent in an undirected tree.'),
      N(11, 'Adds the branch\'s best score if it is positive.', 'A branch is joined only when it adds value; a negative one is simply left out.', 'Recurse into y, then Math.max with 0.', 'Always adding the branch would force bad regions into the piece.', 'Optional children in a maximum-weight connected piece.'),
      N(14, 'Returns x\'s best downward score.', 'The caller decides whether this branch is worth joining.', 'score holds x plus every worthwhile branch.', 'Storing it in an array lets a second pass reuse it, as the faster version does.', 'Returning a subtree summary.'),
      N(16, 'Creates ans, the list of answers in node order.', 'One value is added per root.', 'An empty array that grows by push.', 'Array(n) filled later would work as well.', 'Collecting per-node results.'),
      N(17, 'Tries every node r as the root.', 'Rooted at r, the best piece containing r is grow(r, -1).', 'r runs over all nodes in order.', 'The faster version reroots once instead of restarting n times.', 'Repeating a single-root computation for every root.'),
      N(18, 'Saves r\'s answer.', 'The walk from r with no parent covers the whole tree.', 'push of grow(r, -1).', 'Nothing simpler gives r\'s answer here.', 'Recording one result per start.'),
      N(20, 'Returns every node\'s best score, in node order.', 'Each node has been tried as the root.', 'ans[k] belongs to node k.', 'Printing as it goes would work for a judge that reads output.', 'The end of an all-roots computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n roots walks the whole tree once; recursion depth and the adjacency list are O(n).' },
  },
  optimal: {
    name: 'Rerooting: one pass down, one pass up',
    idea: 'Root the tree at 0. First compute down[x], the best piece containing x that stays inside x\'s subtree. Then pass each child the best score its parent can offer from outside the child\'s subtree: the parent\'s full answer minus what the child contributed. A node\'s answer is down[x] plus that outside offer if positive.',
    watch: ['adj', 'u', 'v', 'down', 'ans', 'x', 'from', 'up', 'y', 'rest'],
    listing: `function solve({ n, edges, good }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const down = Array(n).fill(0);
  const ans = Array(n).fill(0);
  function below(x, from) {
    down[x] = good[x] === 1 ? 1 : -1;
    for (const y of adj[x]) {
      if (y !== from) {
        below(y, x);
        down[x] += Math.max(0, down[y]);
      }
    }
  }
  function reroot(x, from, up) {
    ans[x] = down[x] + Math.max(0, up);
    for (const y of adj[x]) {
      if (y !== from) {
        const rest = ans[x] - Math.max(0, down[y]);
        reroot(y, x, rest);
      }
    }
  }
  below(0, -1);
  reroot(0, -1, 0);
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Both passes walk these lists.', 'Array.from with a factory makes n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u the walk can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge works in both directions.', 'push on the other end\'s list.', 'Leaving it out would hide parts of the tree.', 'Recording the other direction.'),
      N(7, 'Creates down, each node\'s best piece inside its own subtree (rooted at 0).', 'The second pass reuses these values instead of recomputing them.', 'An array of n zeros, filled by below.', 'Recomputing per root is the slower version.', 'Storing subtree DP values.'),
      N(8, 'Creates ans, each node\'s final answer.', 'Filled top-down by reroot.', 'An array of n zeros.', 'A separate up array plus a final sum also works.', 'The output of a rerooting pass.'),
      N(9, 'Defines below(x, from), the downward pass.', 'Children must be finished before their parent can add them.', 'Post-order recursion from root 0.', 'An explicit stack avoids recursion depth limits on huge trees.', 'The first pass of rerooting DP.'),
      N(10, 'Starts down[x] with x\'s own value.', 'x is always in its own piece.', '+1 for a good node, -1 for a bad one.', 'A precomputed ±1 array works too.', 'Initialising a subtree value.'),
      N(11, 'Visits each neighbour y of x.', 'Every neighbour except the parent is a child here.', 'for...of over the neighbour list.', 'Children lists built in advance would skip the parent test.', 'Expanding a node in a tree walk.'),
      N(12, 'Skips the parent.', 'Walking back up would loop.', 'Compares y with from.', 'A visited array does the same.', 'Avoiding the parent in an undirected tree.'),
      N(13, 'Finishes the child y\'s subtree first.', 'down[y] must be known before it is added.', 'A recursive call.', 'Processing nodes in reverse BFS order avoids recursion.', 'Post-order traversal.'),
      N(14, 'Adds the child\'s best piece if it is positive.', 'Joining a branch only makes sense when it adds value.', 'Math.max(0, down[y]) added to down[x].', 'Always adding it would force bad branches in.', 'Optional children in a best connected piece.'),
      N(18, 'Defines reroot(x, from, up), the upward pass.', 'up is the best piece through from that avoids x\'s subtree.', 'Pre-order recursion from root 0, carrying up.', 'Recomputing from each root is the O(n²) version.', 'The second pass of rerooting DP.'),
      N(19, 'Sets x\'s answer: its subtree best plus the outside offer if positive.', 'Every connected piece containing x is its own part below x plus an optional part above.', 'down[x] + Math.max(0, up).', 'Forgetting the Math.max would force a bad parent side in.', 'Combining inside and outside values.'),
      N(20, 'Visits each neighbour y of x.', 'Each child needs its own outside offer.', 'for...of over the neighbour list.', 'Children lists would skip the parent test.', 'Passing values down a tree.'),
      N(21, 'Skips the parent.', 'The parent already has its answer.', 'Compares y with from.', 'A visited array does the same.', 'Avoiding the parent in an undirected tree.'),
      N(22, 'Works out rest, x\'s best piece without y\'s subtree.', 'That is exactly what y can gain by reaching up through x.', 'ans[x] minus the part y contributed, Math.max(0, down[y]).', 'Recomputing x\'s other children each time would cost O(degree²).', 'Removing one child\'s contribution from a total.'),
      N(23, 'Continues into y with that offer.', 'y\'s answer and its children\'s offers depend on it.', 'A recursive call with rest as up.', 'A BFS order with a parent array avoids recursion.', 'Pre-order traversal carrying a value.'),
      N(27, 'Runs the downward pass from root 0.', 'Every down value is needed before rerooting.', 'from = -1 means no parent.', 'Any root works; 0 always exists.', 'Starting a rooted DP.'),
      N(28, 'Runs the upward pass from root 0, with nothing above it.', 'The root has no outside part, so up = 0.', 'Math.max(0, 0) adds nothing at the root.', 'A negative start would be clipped to 0 anyway.', 'Starting the rerooting pass.'),
      N(29, 'Returns every node\'s best score, in node order.', 'Both passes are complete.', 'ans[k] belongs to node k.', 'Printing each value works for a judge that reads output.', 'The end of a rerooting DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each pass visits every node and edge once; down, ans, the adjacency list and the recursion depth are O(n).' },
  },
  teaching: {
    statement: 'A tree has n nodes (0 to n - 1) joined by n - 1 edges. Each node is good or bad. The score of a connected group of nodes is the number of good nodes in it minus the number of bad ones. For every node, report the highest score of a connected group that includes that node.',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs a b. good: n flags, 1 for good and 0 for bad.',
    outputFormat: 'A list of n numbers: entry k is the best score of a connected group containing node k.',
    intuition: 'Give good nodes +1 and bad nodes -1. Rooted somewhere, the best group containing x is x plus, for each neighbouring branch, that branch\'s best group if it is worth more than zero. Computing this for one root is a simple post-order walk; rerooting reuses it for every node.',
    bruteForce: 'Root the tree at every node and run the walk: O(n²).',
    optimal: 'One post-order pass for down values, one pre-order pass that hands each child the parent\'s best score without that child: O(n).',
    edgeCases: ['All nodes bad → every answer is -1 (the node alone).', 'All nodes good → every answer is n (the whole tree).', 'n = 2 → answers depend only on the two flags.', 'A bad node between two good regions → it can still join both if that pays.'],
    mistakes: ['Adding a branch even when its best score is negative.', 'In the upward pass, forgetting to subtract the child\'s own contribution from the parent\'s answer.', 'Subtracting down[y] instead of Math.max(0, down[y]) when y was never added.'],
    hints: ['Turn good and bad into +1 and -1. For a fixed root, which branches should a node include?', 'Once the root\'s answer is known, what does a child need from its parent to get its own answer?'],
    interview: 'Present the single-root DP, then rerooting. Explain "parent answer minus this child\'s contribution" clearly, and mention an iterative traversal for 100,000 nodes to avoid deep recursion.',
  },
  examples: [
    { name: 'Mixed tree', raw: { n: '7', edges: '0 1\n1 2\n1 3\n3 4\n4 5\n4 6', good: '1, 1, 0, 0, 0, 1, 0' }, why: 'The bad chain 3 → 4 is worth crossing for nodes near it (3, 4) but not for nodes 0 and 1, whose best group stays small.' },
    { name: 'All bad', raw: { n: '3', edges: '0 1\n1 2', good: '0, 0, 0' }, why: 'Every branch is negative, so each node stands alone with -1.' },
    { name: 'All good', raw: { n: '4', edges: '0 1\n0 2\n0 3', good: '1, 1, 1, 1' }, why: 'The whole tree is the best group for every node: all answers are 4.' },
    { name: 'Two nodes', raw: { n: '2', edges: '0 1', good: '1, 0' }, why: 'The smallest tree: the good node scores 1, the bad one 0 by joining it.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 2, 3) : randInt(rand, 4, MAX_N);
    const label = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [label[k], label[j]] = [label[j] ?? 0, label[k] ?? 0];
    }
    const lines: string[] = [];
    for (let k = 1; k < n; k++) lines.push(`${S(label[k] ?? 0)} ${S(label[randInt(rand, 0, k - 1)] ?? 0)}`);
    const p = rand();
    const good = Array.from({ length: n }, (): number => (rand() < p ? 1 : 0));
    return { n: S(n), edges: lines.join('\n'), good: good.join(', ') };
  },
});
