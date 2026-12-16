import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
  readonly edges: number[][];
}

const MAX_N = 8;
const MAX_K = 8;

const header = solveNote(
  'counts the unordered pairs of nodes whose path in the tree has exactly k edges',
  'n (nodes 0 to n - 1), k (the wanted distance) and edges (each [a, b], one tree edge)',
  'A plain function over an adjacency list; nothing here needs a class.',
  'Counting pairs of routers exactly k hops apart, or relatives exactly k generations apart in a family tree.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, with the brute force's current distances on the nodes. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const d = Array.isArray(v['d']) ? (v['d'] as unknown[]) : [];
  const dist = Array.from({ length: input.n }, (_, k) => {
    const x = d[k];
    return typeof x === 'number' && x >= 0 ? x : null;
  });
  const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]) : [];
  const x = num(v['x']);
  const y = num(v['y']);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: dist.flatMap((t, k) => (t === null ? [] : [k])),
    frontier: queue.map(S),
    frontierLabel: 'BFS queue',
    dist,
    edge: x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

/** The table cnt[node][depth] of the optimal listing. */
function cntPic(v: Readonly<Record<string, unknown>>, input: In, line: number): Viz {
  const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as unknown[]) : null;
  if (cnt === null) return treePic(v, input);
  const cells = cnt.map((row) => (Array.isArray(row) ? row.map((x) => S(x)) : []));
  const node = num(v['v']);
  const d = num(v['d']);
  const current = node !== null && d !== null && line >= 0 ? ([node, Math.min(input.k, d + 1)] as const) : null;
  return gridViz(cells, {
    rowLabels: cells.map((_, r) => `node ${S(r)}`),
    colLabels: Array.from({ length: input.k + 1 }, (_, c) => `depth ${S(c)}`),
    current,
    depsLabel: 'subtree nodes at that depth',
  });
}

export const distanceInATree = problem<In, number>({
  id: 'distance-in-a-tree',
  title: 'Distance in a Tree',
  source: restCredit(1279, 'Distance in a Tree', [tufPage('distance-in-a-tree', 'Distance in a Tree')]),
  family: 'tree',
  catalogueIds: ['t1279'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'k', label: 'Distance k', hint: `A whole number from 1 to ${S(MAX_K)}: the number of edges a counted pair must be apart.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree. Leave empty when n = 1.', multiline: true },
  ],
  limits: `1–${S(MAX_N)} nodes numbered from 0, k from 1 to ${S(MAX_K)}, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 50,000 nodes with k up to 500; small trees keep every merge visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
    const parent = Array.from({ length: n.input }, (_, x) => x);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    for (const [i, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(i + 1)}: an edge must join two different nodes.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(i + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      parent[ru] = rv;
    }
    return { ok: true, input: { n: n.input, k: k.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ n, k, edges }) {
    const INF = 1e9;
    const g = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b): number => (a === b ? 0 : INF)));
    for (const [a, b] of edges) {
      g[a ?? 0]![b ?? 0] = 1;
      g[b ?? 0]![a ?? 0] = 1;
    }
    for (let m = 0; m < n; m++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) g[a]![b] = Math.min(g[a]![b]!, g[a]![m]! + g[m]![b]!);
    let count = 0;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (g[a]![b] === k) count++;
    return count;
  },
  format: (o) => S(o),
  pic: treePic,
  brute: {
    name: 'BFS from every node',
    idea: 'Run a breadth-first search from each node and count the nodes it finds exactly k edges away. Every unordered pair is found twice, once from each end, so the total is halved at the end. n searches of O(n) make O(n²).',
    watch: ['adj', 'total', 'src', 'd', 'queue', 'h', 'x', 'y'],
    listing: `function solve({ n, k, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  let total = 0;
  for (let src = 0; src < n; src++) {
    const d = Array(n).fill(-1);
    d[src] = 0;
    const queue = [src];
    for (let h = 0; h < queue.length; h++) {
      const x = queue[h];
      if (d[x] === k) total++;
      for (const y of adj[x]) {
        if (d[y] === -1) {
          d[y] = d[x] + 1;
          queue.push(y);
        }
      }
    }
  }
  return total / 2;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Every search needs each node\'s neighbours quickly.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to the neighbour list of u.', 'From u a search can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to the neighbour list of v.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would hide half the tree from some searches.', 'Recording the other direction of an edge.'),
      N(7, 'Starts total, the number of (start, end) hits found.', 'Each search adds the nodes it finds exactly k away.', 'A counter starting at 0.', 'Collecting the pairs in a list would also allow removing duplicates.', 'Counting matches over many searches.'),
      N(8, 'Picks src, the node this search starts from.', 'Every pair has to be seen from at least one of its ends.', 'src runs over all n nodes in order.', 'Starting only from nodes with a smaller number would avoid halving, but needs a filter.', 'Repeating a single-source search for every source.'),
      N(9, 'Creates d, the distances from src, all unknown (-1).', '-1 marks a node this search has not reached.', 'A fresh array of n entries for each start.', 'Infinity also works as "unreached", but -1 prints more simply.', 'Initialising a BFS distance array.'),
      N(10, 'Sets the distance of src to itself to 0.', 'The search starts here, zero edges away.', 'A plain assignment into d.', 'Nothing else is known before the search begins.', 'Seeding a breadth-first search.'),
      N(11, 'Puts src in the queue.', 'BFS expands nodes in the order they are found.', 'An array used as a queue, read with a moving head index.', 'shift() would remove the front but costs O(n) per call.', 'Starting a breadth-first search.'),
      N(12, 'Moves the head h to the next waiting node.', 'Nodes are expanded nearest first.', 'The loop ends when h passes the end of the queue.', 'A while loop with the same index is equivalent.', 'The main loop of a BFS.'),
      N(13, 'Reads the node at the head as x.', 'Its distance is checked and its neighbours examined.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(14, 'Counts x when it lies exactly k edges from src.', 'That makes (src, x) one of the wanted pairs, seen from the src end.', 'd[x] is final once x leaves the queue, so the test is exact.', 'Stopping the search at depth k would save work on deep trees.', 'Counting nodes on one BFS layer.'),
      N(15, 'Visits each neighbour y of x.', 'An unreached neighbour is one edge further than x.', 'for...of over the adjacency list of x.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a graph search.'),
      N(16, 'Checks whether y is still unreached.', 'A node already reached must not be queued again.', 'd[y] is -1 only for unreached nodes.', 'A separate visited array holds the same facts.', 'Avoiding revisits in a BFS.'),
      N(17, 'Sets the distance of y to that of x plus one.', 'y is reached from x by one more edge.', 'd[x] + 1 stored at d[y].', 'In a tree this is the only path, so it is the distance.', 'Recording a BFS layer.'),
      N(18, 'Adds y to the back of the queue.', 'Its own neighbours will be explored in their turn.', 'push appends to the queue array.', 'A DFS with a stack also gives correct tree distances.', 'Enqueuing in a BFS.'),
      N(23, 'Returns half the hits: each unordered pair was found from both ends.', 'The pair (a, b) is counted from a and again from b.', 'total is always even, so the division is exact.', 'Counting only when src < x would avoid the halving.', 'Turning ordered counts into unordered pairs.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n breadth-first searches each visit every node and edge once; one distance array and one queue are reused per search.' },
  },
  optimal: {
    name: 'Depth counts per subtree, merged child by child',
    idea: 'Root the tree at node 0. For every node v keep cnt[v][d], the number of nodes in its subtree d edges below v. When a finished child c is merged into v, a node at depth d below c and a node at depth k - 1 - d below v (in the part merged so far) are exactly k apart through v, so their product is added before the child\'s counts are shifted one level down and added to v. O(n·k) in all.',
    watch: ['adj', 'parent', 'order', 'h', 'x', 'y', 'cnt', 'pairs', 'v', 'c', 'd'],
    pic: cntPic,
    listing: `function solve({ n, k, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, w] of edges) {
    adj[u].push(w);
    adj[w].push(u);
  }
  const parent = Array(n).fill(-1);
  const order = [0];
  for (let h = 0; h < order.length; h++) {
    const x = order[h];
    for (const y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        order.push(y);
      }
    }
  }
  const cnt = Array.from({ length: n }, () => Array(k + 1).fill(0));
  let pairs = 0;
  for (let h = n - 1; h >= 0; h--) {
    const v = order[h];
    cnt[v][0] = 1;
    for (const c of adj[v]) {
      if (c === parent[v]) continue;
      for (let d = 0; d < k; d++) {
        pairs += cnt[c][d] * cnt[v][k - 1 - d];
      }
      for (let d = 0; d < k; d++) {
        cnt[v][d + 1] += cnt[c][d];
      }
    }
  }
  return pairs;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Both the ordering pass and the merging pass walk these lists.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
      N(3, 'Takes each edge [u, w] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring; w is used so v stays free for the node being merged.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds w to the neighbour list of u.', 'From u the walk can step to w.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to the neighbour list of w.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would hide children from their parents.', 'Recording the other direction of an edge.'),
      N(7, 'Creates parent, every entry -1 (unknown).', 'Rooting the tree at 0 means each other node gets one parent.', 'Array(n).fill(-1); node 0 keeps -1 as the root.', 'A visited array would also stop the walk going back up.', 'Turning an unrooted tree into a rooted one.'),
      N(8, 'Starts order with the root, node 0.', 'order will list every node before all of its children.', 'An array that doubles as the BFS queue.', 'A recursive DFS gives a usable order too, but deep trees can overflow the stack.', 'Producing a top-down order of a tree.'),
      N(9, 'Moves h along order, one node at a time.', 'Each node discovered is expanded once.', 'The loop ends when h passes the end of order.', 'A while loop with the same index is equivalent.', 'Breadth-first walk of a tree.'),
      N(10, 'Reads the node at position h as x.', 'Its children are about to be found.', 'order[h] is the next node to expand.', 'Writing order[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(11, 'Visits each neighbour y of x.', 'Every neighbour except the parent is a child of x.', 'for...of over the adjacency list of x.', 'Keeping a separate children list would avoid the parent test later.', 'Expanding a node in a tree walk.'),
      N(12, 'Checks that y is not the parent of x.', 'Going back up would revisit a node and loop forever.', 'In a tree the only already-seen neighbour is the parent.', 'A visited array does the same and also works for general graphs.', 'Avoiding the edge back to the parent.'),
      N(13, 'Records x as the parent of y.', 'The merge pass needs to tell children from the parent.', 'A plain assignment into parent.', 'Storing depth too would allow other queries; it is not needed here.', 'Rooting a tree during a walk.'),
      N(14, 'Appends y to order.', 'y comes after its parent, so reading order backwards gives children before parents.', 'push adds it to the back.', 'Pushing onto a separate stack would give a DFS order instead.', 'Building a top-down order.'),
      N(18, 'Creates cnt, a row of k + 1 zeros per node.', 'cnt[v][d] will count nodes d edges below v inside its subtree.', 'Depths beyond k never matter, so each row stops at depth k.', 'A row of length n would waste memory for small k.', 'Depth histograms for tree pair counting.'),
      N(19, 'Starts pairs, the answer, at 0.', 'Each merge adds the pairs whose path turns at v.', 'A counter starting at 0.', 'A list of pairs would grow quadratically.', 'Counting combinations while merging.'),
      N(20, 'Walks order backwards, from the last node to the root.', 'A node can only be merged once all its children are complete.', 'h counts down from n - 1 to 0.', 'Recursion would give the same bottom-up order.', 'Bottom-up processing of a rooted tree.'),
      N(21, 'Reads the node being finished as v.', 'Its children are already complete, so they can be merged in.', 'order[h] is the node at this position.', 'Iterating the children directly would need the order anyway.', 'Post-order processing.'),
      N(22, 'Puts v itself in its own count at depth 0.', 'v is 0 edges below itself and can be one end of a pair.', 'A plain assignment of 1.', 'Adding v after the merges would miss pairs with v as an end.', 'Initialising a subtree histogram.'),
      N(23, 'Visits each neighbour c of v.', 'Each child is merged into v one at a time.', 'for...of over the adjacency list of v.', 'Merging all children at once would count pairs inside one child.', 'Combining child results.'),
      N(24, 'Skips the parent of v.', 'The parent is not part of the subtree of v.', 'continue jumps to the next neighbour.', 'A children list built earlier would make this test unnecessary.', 'Telling children from the parent.'),
      N(25, 'Tries every depth d of a node below c.', 'That node is d + 1 edges below v, so its partner must be k - 1 - d below v.', 'd runs from 0 to k - 1.', 'Going past k - 1 would need a negative partner depth.', 'Pairing depths that add up to k.'),
      N(26, 'Adds the pairs that meet at v: one end in c, one in the part merged so far.', 'Their path goes from one end up to v and down to the other, d + 1 + (k - 1 - d) = k edges.', 'The product of the two counts is the number of such pairs.', 'Merging first and then counting would pair c with itself.', 'Counting pairs across two groups.'),
      N(28, 'Tries every depth d below c again.', 'Now the counts of c are folded into v.', 'd runs from 0 to k - 1; depth k of c would be k + 1 below v, too deep.', 'One combined loop would mix new counts into the pairing above.', 'Merging a child histogram.'),
      N(29, 'Adds the nodes d below c to those d + 1 below v.', 'Each is one more edge away from v than from c.', 'An addition shifted by one place.', 'Copying the arrays would cost the same but use more memory.', 'Shifting depths when moving up a tree.'),
      N(33, 'Returns the number of pairs exactly k apart.', 'Every pair was counted once, at the highest node on its path.', 'pairs holds the running total.', 'Returning cnt as well would give the counts for every depth at once.', 'The end of a bottom-up count.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n·k)', reason: 'Every edge is merged once, with two loops of k steps; the table cnt holds k + 1 counts per node.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes and a number k. Count the unordered pairs of different nodes {a, b} whose path in the tree has exactly k edges. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. k: the wanted distance. edges: n - 1 lines "a b", each an undirected edge of the tree.',
    outputFormat: 'One number: how many unordered pairs are exactly k edges apart. The original asks for a 64-bit integer because the count can reach n²/2.',
    intuition: 'Every path in a rooted tree has one highest node where it turns. Count each pair there: if v has depth histograms of its children, a node d + 1 below v on one side and a node k - 1 - d below v on another side are exactly k apart. Merging children one at a time keeps both ends from coming out of the same child.',
    bruteForce: 'BFS from every node and count the nodes found at distance k, then halve: O(n²), too slow for 50,000 nodes.',
    optimal: 'Root the tree, process nodes bottom-up, keep cnt[v][0..k], and for each child first count cross pairs, then merge its shifted counts into v: O(n·k) time and memory.',
    edgeCases: ['n = 1 → no pairs at all; the answer is 0.', 'k = 1 → every edge is one pair, so the answer is n - 1.', 'k larger than the longest path → the answer is 0.', 'A star with k = 2 → every two leaves form a pair.'],
    mistakes: ['Counting ordered pairs and forgetting to halve (or halving a count that was already unordered).', 'Adding a child\'s counts into v before pairing them, which pairs nodes inside the same child.', 'Keeping depth rows of length n instead of k + 1, which runs out of memory for n = 50,000.', 'Using a 32-bit integer for the answer.'],
    hints: ['Root the tree. Where does a path between two nodes turn around?', 'What would you need to know about each child subtree to count paths through v?', 'Merge children one by one so the two ends cannot come from the same child.'],
    interview: 'Explain the "count at the highest node" idea and why merging child by child avoids double counting. Mention that centroid decomposition solves the same question in O(n log n) when k is large, and that small-to-large merging of depth arrays is another option.',
  },
  examples: [
    { name: 'Branching tree, k = 2', raw: { n: '6', k: '2', edges: '0 1\n1 2\n1 3\n3 4\n3 5' }, why: 'Pairs turn at node 1 and at node 3; both merge loops and the parent skip run.' },
    { name: 'One node', raw: { n: '1', k: '1', edges: '' }, why: 'The smallest tree: no pair exists, so the answer is 0.' },
    { name: 'A path, k = 3', raw: { n: '5', k: '3', edges: '0 1\n1 2\n2 3\n3 4' }, why: 'Only the pairs (0, 3) and (1, 4) are three edges apart.' },
    { name: 'k longer than any path', raw: { n: '4', k: '5', edges: '0 1\n0 2\n0 3' }, why: 'A star has paths of at most 2 edges, so nothing is counted.' },
    { name: 'k = 1', raw: { n: '4', k: '1', edges: '2 0\n2 1\n1 3' }, why: 'With k = 1 every edge is one pair, so the answer is n - 1 = 3.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const k = rand() < 0.2 ? 1 : randInt(rand, 1, Math.min(MAX_K, n + 1));
    const label = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      [label[i], label[j]] = [label[j] ?? 0, label[i] ?? 0];
    }
    const lines: string[] = [];
    for (let i = 1; i < n; i++) lines.push(`${S(label[i] ?? 0)} ${S(label[randInt(rand, 0, i - 1)] ?? 0)}`);
    return { n: S(n), k: S(k), edges: lines.join('\n') };
  },
});
