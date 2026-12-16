import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 8;

const header = solveNote(
  'returns the largest number of tree edges that can be chosen so that no two chosen edges touch the same node',
  'n (nodes 0 to n - 1) and edges (each [a, b], one undirected tree edge)',
  'A plain function over arrays; the tree needs no node objects.',
  'Pairing up neighbours in a hierarchy (mentor and mentee, desk partners) so that as many pairs as possible form.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree; chosen pairs are drawn as highlighted edges. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const flags = Array.isArray(v['used']) ? (v['used'] as unknown[]) : Array.isArray(v['matched']) ? (v['matched'] as unknown[]) : [];
  const on = flags.flatMap((f, k) => (f === true ? [k] : []));
  const parent = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : [];
  const pairs: Array<readonly [number, number]> = [];
  if (Array.isArray(v['used'])) {
    const taken = new Set<number>();
    for (const [a, b] of input.edges) {
      const x = a ?? 0;
      const y = b ?? 0;
      if (flags[x] === true && flags[y] === true && !taken.has(x) && !taken.has(y)) {
        pairs.push([x, y]);
        taken.add(x);
        taken.add(y);
      }
    }
  } else {
    for (const [a, b] of input.edges) {
      const x = a ?? 0;
      const y = b ?? 0;
      if (flags[x] === true && flags[y] === true && (parent[x] === y || parent[y] === x)) pairs.push([x, y]);
    }
  }
  const x = num(v['x']);
  const p = num(v['p']);
  const a = num(v['a']);
  const b = num(v['b']);
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).map(S) : [];
  const best = num(v['best']) ?? num(v['count']);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([u, w]) => ({ u: u ?? 0, v: w ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: on,
    frontier: order.length > 0 ? order : best === null ? [] : [`pairs ${S(best)}`],
    frontierLabel: order.length > 0 ? 'BFS order (root first)' : 'pairs counted',
    dist: Array.from({ length: input.n }, () => null),
    edge: a !== null && b !== null ? [a, b] : x !== null && p !== null && p >= 0 ? [x, p] : null,
    treeEdges: pairs,
  };
}

export const treeMatching = problem<In, number>({
  id: 'tree-matching',
  title: 'Tree Matching',
  source: restCredit(1148, 'Tree Matching', [
    tufPage('tree-matching-i', 'Tree Matching'),
    page('CSES Problem Set 1130 (a similar task)', 'https://cses.fi/problemset/task/1130', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t1148'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree (connected, no cycles). Leave empty when n = 1.' },
  ],
  limits: `1–${S(MAX_N)} nodes, numbered from 0, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 200,000 of them; eight keep the brute-force search short.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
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
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ n, edges }) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
      adj[a ?? 0]!.push(b ?? 0);
      adj[b ?? 0]!.push(a ?? 0);
    }
    const go = (x: number, from: number): [number, number] => {
      let free = 0;
      let gain = Number.NEGATIVE_INFINITY;
      for (const y of adj[x]!) {
        if (y === from) continue;
        const [freeY, takenY] = go(y, x);
        const bestY = Math.max(freeY, takenY);
        free += bestY;
        gain = Math.max(gain, freeY + 1 - bestY);
      }
      return [free, gain === Number.NEGATIVE_INFINITY ? Number.NEGATIVE_INFINITY : free + gain];
    };
    const [a, b] = go(0, -1);
    return Math.max(a, b);
  },
  format: (o) => S(o),
  pic: treePic,
  brute: {
    name: 'Try every edge in or out (backtracking)',
    idea: 'Walk the edge list. For each edge, first try leaving it out, then, if neither end is already used, try taking it. When every edge has been decided, the number taken is one valid matching; keep the largest. The number of branches grows exponentially with the number of edges.',
    watch: ['used', 'best', 'i', 'count', 'a', 'b'],
    listing: `function solve({ n, edges }) {
  const used = new Array(n).fill(false);
  let best = 0;
  function pick(i, count) {
    if (i === edges.length) {
      best = Math.max(best, count);
      return;
    }
    pick(i + 1, count);
    const [a, b] = edges[i];
    if (!used[a] && !used[b]) {
      used[a] = true;
      used[b] = true;
      pick(i + 1, count + 1);
      used[a] = false;
      used[b] = false;
    }
  }
  pick(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates used, one flag per node, all false.', 'A node may belong to at most one chosen edge.', 'new Array(n).fill(false) gives n flags.', 'A Set of used nodes works too, at a little more cost.', 'Tracking which resources a partial choice has taken.'),
      N(3, 'Starts best, the largest matching found, at 0.', 'Choosing no edges at all is always allowed.', 'A plain number that only grows.', 'Collecting all matchings and taking the largest would use far more memory.', 'Keeping a running maximum in a search.'),
      N(4, 'Defines pick(i, count): decide edges i onward, with count already taken.', 'Each edge is either in or out; recursion explores both choices.', 'i indexes the edge list; count is the size of the matching so far.', 'Looping over all 2^(n-1) bitmasks does the same with more checking.', 'Include/exclude backtracking.'),
      N(5, 'Checks whether every edge has been decided.', 'Then the edges taken form a finished matching.', 'i has run past the last edge index.', 'Checking i > edges.length - 1 says the same, less clearly.', 'The base case of a decision recursion.'),
      N(6, 'Keeps the larger of best and this matching\'s size.', 'Only the largest matching is the answer.', 'Math.max of the two numbers.', 'An if with an assignment does the same.', 'Updating a running maximum.'),
      N(7, 'Ends this branch.', 'Nothing is left to decide here.', 'A bare return goes back to the caller.', 'Falling through would read edges[i] past the end.', 'Leaving a base case.'),
      N(9, 'Tries leaving edge i out.', 'Skipping an edge is always allowed.', 'Recurses on the next edge with the same count.', 'Trying "take" first gives the same result in another order.', 'The exclude branch of backtracking.'),
      N(10, 'Reads edge i as its two ends a and b.', 'Both ends must be free to take the edge.', 'Array destructuring of the pair.', 'Writing edges[i][0] each time reads worse.', 'Unpacking an edge.'),
      N(11, 'Checks whether both ends are still free.', 'Two chosen edges may not share a node.', 'Both flags must be false.', 'Pre-filtering edges per node would avoid some dead branches.', 'Pruning invalid choices early.'),
      N(12, 'Marks a as used.', 'Later edges touching a are now blocked.', 'used[a] becomes true.', 'A counter per node works too but a flag is enough.', 'Making a choice before recursing.'),
      N(13, 'Marks b as used.', 'Later edges touching b are now blocked.', 'used[b] becomes true.', 'Marking only one end would allow overlapping edges.', 'Making a choice before recursing.'),
      N(14, 'Tries taking edge i.', 'The matching grows by one edge.', 'Recurses on the next edge with count + 1.', 'Passing count avoids a shared counter that needs undoing.', 'The include branch of backtracking.'),
      N(15, 'Frees node a again.', 'Other branches must see a as free.', 'used[a] goes back to false.', 'Copying the flags per call avoids undoing but costs O(n) each time.', 'Undoing a choice when backtracking.'),
      N(16, 'Frees node b again.', 'Other branches must see b as free.', 'used[b] goes back to false.', 'Forgetting this undo silently loses matchings.', 'Undoing a choice when backtracking.'),
      N(19, 'Starts the search at edge 0 with nothing taken.', 'Every matching is reached from here.', 'Calls pick(0, 0).', 'An explicit stack of choices works without recursion.', 'Kicking off a backtracking search.'),
      N(20, 'Returns the largest matching found.', 'Every in/out combination has been explored.', 'best holds the maximum size.', 'Returning the chosen edges as well would show one best matching.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each of the n - 1 edges branches into in and out, so up to 2^(n-1) leaves; the recursion is n deep and the flags take n slots.' },
  },
  optimal: {
    name: 'Greedy from the leaves up',
    idea: 'Root the tree and list the nodes in BFS order. Walk that list backwards (deepest nodes first). Whenever a node and its parent are both still free, pair them. Matching a leaf with its parent is never worse than leaving the leaf out, so this greedy choice is always safe.',
    watch: ['adj', 'parent', 'order', 'h', 'x', 'y', 'matched', 'count', 'k', 'p'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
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
  const matched = new Array(n).fill(false);
  let count = 0;
  for (let k = n - 1; k > 0; k--) {
    const x = order[k];
    const p = parent[x];
    if (!matched[x] && !matched[p]) {
      matched[x] = true;
      matched[p] = true;
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'Rooting the tree needs every node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, v] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Indexing e[0] and e[1] reads the same values.', 'Reading an edge list into a graph.'),
      N(4, 'Adds v to u\'s neighbour list.', 'From u you can step to v.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
      N(5, 'Adds u to v\'s neighbour list.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving this out would make some nodes unreachable.', 'Recording the other direction of an edge.'),
      N(7, 'Creates parent, -1 for every node.', 'Each node will be paired, if at all, with its parent.', 'The root keeps -1: it has no parent.', 'A recursive DFS could pass the parent down instead.', 'Rooting a tree before a bottom-up pass.'),
      N(8, 'Starts the BFS order with node 0 as the root.', 'Any node can be the root; the answer does not change.', 'order doubles as the BFS queue.', 'A DFS post-order works just as well.', 'Ordering a tree so children come after parents.'),
      N(9, 'Moves the head h through the order list.', 'Each node is expanded once, root first.', 'The loop ends when h passes the end of order.', 'shift() on a queue would cost O(n) per call.', 'The main loop of a BFS.'),
      N(10, 'Reads the node at the head as x.', 'Its children are about to be found.', 'order[h] is the next node to expand.', 'Writing order[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(11, 'Visits each neighbour y of x.', 'Every neighbour except the parent is a child.', 'for...of over x\'s adjacency list.', 'Scanning all edges instead would cost O(n) per node.', 'Expanding a node in a tree search.'),
      N(12, 'Checks that y is not x\'s parent.', 'Going back up would revisit a node.', 'In a tree the parent is the only visited neighbour.', 'A visited array says the same for general graphs.', 'Avoiding the parent in a tree walk.'),
      N(13, 'Records x as y\'s parent.', 'The greedy pass pairs y with exactly this node.', 'parent[y] becomes x.', 'Storing children lists instead needs more memory.', 'Rooting a tree before a bottom-up pass.'),
      N(14, 'Appends y to the order.', 'Children land after their parents, so the reverse order is deepest first.', 'push adds to the back.', 'A DFS stack gives another valid order.', 'Building a BFS order.'),
      N(18, 'Creates matched, one flag per node, all false.', 'A node may be in at most one pair.', 'new Array(n).fill(false).', 'Storing each node\'s partner would also show the pairs.', 'Tracking used nodes in a greedy matching.'),
      N(19, 'Starts the pair count at 0.', 'Each pair made adds one.', 'A plain counter.', 'Counting matched flags at the end and halving works too.', 'Counting greedy choices.'),
      N(20, 'Walks the BFS order backwards, skipping the root at index 0.', 'Children are handled before their parents, leaves first.', 'k runs from n - 1 down to 1; the root has no parent to pair with.', 'A post-order DFS gives the same bottom-up order.', 'Bottom-up processing of a tree.'),
      N(21, 'Reads the node at position k as x.', 'It is the deepest node not yet handled.', 'order[k] from the BFS list.', 'Indexing order[k] each time reads worse.', 'Bottom-up processing of a tree.'),
      N(22, 'Reads x\'s parent as p.', 'The only edge x can still use is the one up to p.', 'parent[x], set during the BFS.', 'All of x\'s child edges were already decided.', 'Bottom-up processing of a tree.'),
      N(23, 'Checks whether x and p are both free.', 'If so, pairing them can never make the answer worse.', 'Both flags must be false.', 'Pairing x with a child instead was already considered when that child was handled.', 'The greedy leaf rule for tree matching.'),
      N(24, 'Marks x as matched.', 'x is now in a pair.', 'matched[x] becomes true.', 'Storing the partner would let the pairs be printed.', 'Making a greedy choice.'),
      N(25, 'Marks p as matched.', 'p cannot pair with its own parent or another child now.', 'matched[p] becomes true.', 'Forgetting this would let p be paired twice.', 'Making a greedy choice.'),
      N(26, 'Adds one to the pair count.', 'One more edge is in the matching.', 'count++ increments it.', 'count += 1 is the same.', 'Counting greedy choices.'),
      N(29, 'Returns the number of pairs.', 'Every node has been handled bottom-up.', 'count is the size of the greedy matching, which is the maximum.', 'A tree DP with "x free" and "x matched" states also gives it.', 'The end of a greedy pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One BFS visits every node and edge once, and one backward pass looks at every node once; the arrays hold n entries each.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes joined by n - 1 undirected edges. Choose as many edges as you can so that no node is an end of two chosen edges. Report how many edges you chose. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs a b, each an undirected edge of the tree.',
    outputFormat: 'One number: the largest number of edges that pairwise share no node.',
    intuition: 'Look at a deepest leaf. If it is not paired with its parent, either the parent is paired with someone else, or nothing; swapping that pair for the leaf\'s edge never loses. So pair leaves with parents, remove them, and repeat. Processing nodes deepest-first does exactly that.',
    bruteForce: 'Decide every edge in or out with backtracking and keep the largest valid choice: exponential, only possible for tiny trees.',
    optimal: 'Root the tree, list nodes in BFS order, walk it backwards, and pair a node with its parent whenever both are free: O(n). A DP with two states per node (free / matched to a child) gives the same answer and generalises to weighted edges.',
    edgeCases: ['n = 1 → no edges, answer 0.', 'Two nodes → one edge, answer 1.', 'A star → only one pair is possible, answer 1.', 'A path of n nodes → ⌊n / 2⌋ pairs.'],
    mistakes: ['Greedily pairing from the root downwards: pairing the root first can block two leaf pairs.', 'Forgetting to mark both ends as matched.', 'Writing the DFS recursively for 200,000 nodes in a language with a small call stack.'],
    hints: ['Where must a leaf\'s edge go if the leaf is matched at all?', 'If you handle nodes from the bottom of the tree up, when is it safe to pair a node with its parent?'],
    interview: 'Explain the exchange argument for the leaf rule, then give the O(n) greedy. Mention the two-state tree DP as the general tool (it also handles weighted edges, where greedy fails), and an iterative traversal for deep trees.',
  },
  examples: [
    { name: 'Branching tree', raw: { n: '7', edges: '0 1\n0 2\n1 3\n1 4\n2 5\n5 6' }, why: 'Leaves pair upwards: 6–5 and 3–1 (or 4–1); then 2 and 0 are free and pair too, giving 3.' },
    { name: 'A star', raw: { n: '5', edges: '0 1\n0 2\n0 3\n0 4' }, why: 'Every edge touches the centre, so only one can be chosen.' },
    { name: 'One node', raw: { n: '1', edges: '' }, why: 'The smallest tree: no edges, answer 0.' },
    { name: 'A path', raw: { n: '6', edges: '0 1\n1 2\n2 3\n3 4\n4 5' }, why: 'Six nodes in a line pair up perfectly: 3 pairs.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const label = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [label[k], label[j]] = [label[j] ?? 0, label[k] ?? 0];
    }
    const lines: string[] = [];
    for (let k = 1; k < n; k++) lines.push(`${S(label[k] ?? 0)} ${S(label[randInt(rand, 0, k - 1)] ?? 0)}`);
    return { n: S(n), edges: lines.join('\n') };
  },
});
