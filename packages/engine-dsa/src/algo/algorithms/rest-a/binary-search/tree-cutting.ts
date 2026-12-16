import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
  readonly edges: number[][];
}

const MAX_N = 10;

const header = solveNote(
  'returns the largest size the smallest piece can have after cutting exactly k edges of the tree',
  'n (nodes 0 to n - 1), k (edges to cut) and edges (each [a, b], one tree edge)',
  'A plain function over an adjacency list; nothing here needs a class.',
  'Splitting a network or an organisation chart into k + 1 connected teams that are as even as possible at the small end.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The tree, each node labelled with its current piece size sz. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const sz = Array.isArray(v['sz']) ? (v['sz'] as unknown[]) : [];
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const parent = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : [];
  const h = num(v['h']);
  const node = num(v['v']) ?? num(v['x']);
  const done = h !== null && sz.length > 0 ? order.slice(h + 1) : [];
  const treeEdges: Array<readonly [number, number]> = [];
  for (let c = 0; c < input.n; c++) {
    const p = parent[c];
    if (typeof p === 'number' && p >= 0) treeEdges.push([p, c]);
  }
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: node,
    settled: done,
    frontier: sz.length > 0 ? [`pieces ${S(v['pieces'] ?? 0)}`, `trying ${S(v['mid'] ?? v['x'] ?? '')}`] : order.map(S),
    frontierLabel: sz.length > 0 ? 'check in progress' : 'top-down order',
    dist: Array.from({ length: input.n }, (_, c) => {
      const t = sz[c];
      return typeof t === 'number' ? t : null;
    }),
    edge: null,
    treeEdges,
  };
}

/** Shared parse: a tree on n nodes, and 1 ≤ k < n. */
function parseTree(raw: Readonly<Record<string, string>>): Parsed<In> {
  const n = intValue(raw['n'], 'n', 2, MAX_N);
  if (!n.ok) return n;
  const k = intValue(raw['k'], 'k', 1, n.input - 1);
  if (!k.ok) return k;
  const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
  if (!e.ok) return e;
  if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
  const root = Array.from({ length: n.input }, (_, x) => x);
  const find = (x: number): number => {
    let r = x;
    while (root[r] !== r) r = root[r] ?? r;
    return r;
  };
  for (const [i, { u, v }] of e.input.entries()) {
    if (u === v) return err('edges', `Line ${S(i + 1)}: an edge must join two different nodes.`);
    const ru = find(u);
    const rv = find(v);
    if (ru === rv) return err('edges', `Line ${S(i + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
    root[ru] = rv;
  }
  return { ok: true, input: { n: n.input, k: k.input, edges: e.input.map(({ u, v }) => [u, v]) } };
}

const prep = (line: number): ReturnType<typeof N>[] => [
  N(2, 'Creates adj, one empty neighbour list per node.', 'Rooting the tree needs each node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list for a tree.'),
  N(3, 'Takes each edge [a, b] in turn.', 'Both ends of every edge must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list into a graph.'),
  N(4, 'Adds b to the neighbour list of a.', 'From a the walk can step to b.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an undirected edge.'),
  N(5, 'Adds a to the neighbour list of b.', 'The edge can be walked both ways.', 'push on the other end\'s list.', 'Leaving it out would hide children from their parents.', 'Recording the other direction of an edge.'),
  N(7, 'Creates parent, every entry -1 (unknown).', 'The check moves piece sizes from a node up to its parent.', 'Array(n).fill(-1); node 0 keeps -1 as the root.', 'Any node could be the root; 0 is simplest.', 'Rooting an unrooted tree.'),
  N(8, 'Starts order with the root, node 0.', 'order lists every node before its children, so read backwards it is bottom-up.', 'An array that doubles as the BFS queue.', 'A recursive DFS would also work but can overflow the stack on a long path.', 'Producing a top-down order of a tree.'),
  N(9, 'Moves h along order, one node at a time.', 'Each discovered node is expanded once.', 'The loop ends when h passes the end of order.', 'A while loop with the same index is equivalent.', 'Breadth-first walk of a tree.'),
  N(10, 'Reads the node at position h as x.', 'Its children are about to be found.', 'order[h] is the next node to expand.', 'Writing order[h] each time reads worse.', 'Dequeuing in a BFS.'),
  N(11, 'Visits each neighbour y of x.', 'Every neighbour other than the parent is a child.', 'for...of over the adjacency list of x.', 'A children list would avoid the parent test.', 'Expanding a node in a tree walk.'),
  N(12, 'Checks that y is not the parent of x.', 'Going back up would revisit nodes forever.', 'In a tree the only seen neighbour is the parent.', 'A visited array does the same for general graphs.', 'Avoiding the edge back to the parent.'),
  N(13, 'Records x as the parent of y.', 'Sizes of y\'s piece flow up to x in the check.', 'A plain assignment into parent.', 'Storing depth too is not needed here.', 'Rooting a tree during a walk.'),
  N(14, 'Appends y to order.', 'y comes after its parent, so reading order backwards gives children first.', 'push adds it to the back.', 'A separate stack would give a DFS order instead.', 'Building a top-down order.'),
  N(line, 'Sets hi, the largest size the smallest piece could ever have.', 'k + 1 pieces share n nodes, so the smallest has at most n / (k + 1).', 'Math.floor rounds down to a whole size.', 'Starting from n works too but wastes checks.', 'Bounding the answer before searching it.'),
];

const checkNotes = (base: number, mid: string): ReturnType<typeof N>[] => [
  N(base, `Gives every node a starting piece size of 1 for the target ${mid}.`, 'Each node first counts only itself; children add theirs as they finish.', 'Array(n).fill(1).', 'Computing subtree sizes once is not enough: cut pieces must stop adding up.', 'Initialising a greedy subtree pass.'),
  N(base + 1, 'Starts pieces, the number of pieces of size at least the target, at 0.', 'The target is possible when at least k + 1 such pieces can be cut off.', 'A counter starting at 0.', 'Counting cuts instead needs a separate test for the root\'s leftover piece.', 'Counting greedy cuts.'),
  N(base + 2, 'Walks order backwards, children before parents.', 'A node\'s size is final only after all its children reported.', 'h counts down from n - 1 to 0.', 'A recursive post-order does the same.', 'Bottom-up processing of a rooted tree.'),
  N(base + 3, 'Reads the node being finished as v.', 'Its size sz[v] is now final.', 'order[h] is the node at this position.', 'Using order[h] inline reads worse.', 'Post-order processing.'),
  N(base + 4, `Checks whether v's piece has reached the target ${mid}.`, 'Cutting it off as soon as it is big enough leaves the most nodes for other pieces.', 'sz[v] holds v plus every child piece that was not cut.', 'Waiting to cut higher up only makes this piece bigger than needed.', 'The greedy rule: cut a piece the moment it is large enough.'),
  N(base + 5, 'Counts v\'s piece as one finished piece (cutting the edge above it).', 'This piece has at least the target size.', 'pieces++; v sends nothing to its parent.', 'For the root no edge is cut; its piece simply counts.', 'Recording a greedy cut.'),
  N(base + 6, 'Otherwise, for a node that has a parent, hands its small piece up.', 'A piece below the target must stay joined to its parent.', 'The test h > 0 skips the root, which has no parent.', 'Testing parent[v] >= 0 means the same thing.', 'Merging an unfinished piece upwards.'),
  N(base + 7, 'Adds v\'s piece size to its parent\'s.', 'The parent\'s piece now also contains these nodes.', 'sz[parent[v]] += sz[v].', 'Keeping lists of nodes would show the pieces but costs more.', 'Accumulating subtree sizes.'),
  N(base + 10, 'Checks whether at least k + 1 pieces reached the target.', 'Extra pieces can always be merged into a neighbour, keeping all pieces at least the target.', 'Compares the count with k + 1.', 'Requiring exactly k + 1 would wrongly reject targets.', 'The feasibility test of binary search on the answer.'),
];

export const treeCutting = problem<In, number>({
  id: 'tree-cutting',
  title: 'Tree Cutting',
  source: restCredit(1281, 'Tree Cutting', [
    tufPage('tree-cutting', 'Tree Cutting'),
    page('Codeforces 1946C (a similar problem: cut k edges, maximise the smallest piece)', 'https://codeforces.com/problemset/problem/1946/C', 'related'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1281'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'k', label: 'Cuts k', hint: 'A whole number from 1 to n - 1: exactly this many edges are cut.' },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b", together forming one tree.', multiline: true },
  ],
  limits: `2–${S(MAX_N)} nodes numbered from 0, 1 ≤ k < n, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 100,000 of them; small trees keep every check visible.)`,
  parse: parseTree,
  oracle({ n, k, edges }) {
    let best = 0;
    const pick = (from: number, chosen: number[]): void => {
      if (chosen.length === k) {
        const cut = new Set(chosen);
        const nb: number[][] = Array.from({ length: n }, (): number[] => []);
        edges.forEach(([a, b], i) => {
          if (!cut.has(i)) {
            nb[a ?? 0]!.push(b ?? 0);
            nb[b ?? 0]!.push(a ?? 0);
          }
        });
        const seen: boolean[] = Array.from({ length: n }, (): boolean => false);
        let small = n;
        for (let s = 0; s < n; s++) {
          if (seen[s]) continue;
          seen[s] = true;
          const q = [s];
          for (let i = 0; i < q.length; i++) for (const y of nb[q[i] ?? 0]!) if (!seen[y]) { seen[y] = true; q.push(y); }
          small = Math.min(small, q.length);
        }
        best = Math.max(best, small);
        return;
      }
      for (let i = from; i < edges.length; i++) pick(i + 1, [...chosen, i]);
    };
    pick(0, []);
    return best;
  },
  format: (o) => S(o),
  pic: treePic,
  brute: {
    name: 'Try every target size from the largest down',
    idea: 'For a target size x, a greedy bottom-up pass cuts a piece off as soon as it has x nodes and counts how many pieces of size at least x it gets; x works when there are at least k + 1. Try x = n / (k + 1), then one less, and so on; the first that works is the answer. Up to n / (k + 1) passes of O(n).',
    watch: ['adj', 'parent', 'order', 'h', 'x', 'y', 'hi', 'sz', 'pieces', 'v'],
    listing: `function solve({ n, k, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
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
  const hi = Math.floor(n / (k + 1));
  for (let x = hi; x > 1; x--) {
    const sz = Array(n).fill(1);
    let pieces = 0;
    for (let h = n - 1; h >= 0; h--) {
      const v = order[h];
      if (sz[v] >= x) {
        pieces++;
      } else if (h > 0) {
        sz[parent[v]] += sz[v];
      }
    }
    if (pieces >= k + 1) return x;
  }
  return 1;
}`,
    notes: [
      header,
      ...prep(18),
      N(19, 'Tries each target size x from hi down to 2.', 'The first size that works, going down, is the largest possible.', 'x counts down; size 1 always works, so it is the fallback below.', 'Counting up and keeping the last success also works but always runs every check.', 'Linear search over candidate answers.'),
      ...checkNotes(20, 'x'),
      N(32, 'Returns 1 when no larger target worked.', 'Cutting any k edges gives pieces of at least one node each.', 'Reached only when every x from hi down to 2 failed.', 'Checking x = 1 in the loop would give the same answer one pass later.', 'The fallback of a downward search.'),
    ],
    complexity: { time: 'O(n²/k)', space: 'O(n)', reason: 'Up to n / (k + 1) targets are tried, each with one O(n) greedy pass; the arrays hold one entry per node.' },
  },
  optimal: {
    name: 'Binary search on the answer with a greedy check',
    idea: 'If the smallest piece can have x nodes it can also have any fewer, so the targets that work form a prefix 1..answer. Binary search that prefix: each probe runs the same greedy bottom-up pass, cutting a piece off as soon as it reaches the target and asking whether at least k + 1 pieces came out. O(n log n).',
    watch: ['adj', 'parent', 'order', 'h', 'x', 'y', 'lo', 'hi', 'mid', 'sz', 'pieces', 'v'],
    listing: `function solve({ n, k, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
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
  let hi = Math.floor(n / (k + 1));
  let lo = 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const sz = Array(n).fill(1);
    let pieces = 0;
    for (let h = n - 1; h >= 0; h--) {
      const v = order[h];
      if (sz[v] >= mid) {
        pieces++;
      } else if (h > 0) {
        sz[parent[v]] += sz[v];
      }
    }
    if (pieces >= k + 1) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      ...prep(18),
      N(19, 'Sets lo to 1, a size that always works.', 'Any k cuts give pieces of at least one node.', 'lo is always a target known to be possible.', 'Starting at 0 would need an extra test at the end.', 'Setting up binary search on the answer.'),
      N(20, 'Keeps searching while lo and hi differ.', 'The answer lies in lo..hi; the loop narrows it to one value.', 'When lo equals hi that value is the answer.', 'lo <= hi with a separate best variable is the other common form.', 'The loop of a binary search for the last true value.'),
      N(21, 'Picks mid, the middle target, rounded up.', 'Rounding up makes lo = mid always move lo forward, so the loop ends.', 'Math.ceil of the average.', 'Rounding down here would loop forever when hi = lo + 1.', 'Choosing the probe in a "last true" binary search.'),
      ...checkNotes(22, 'mid'),
      N(33, 'Keeps mid as possible: the answer is mid or larger.', 'mid passed the check, so lo can move up to it.', 'lo = mid; hi stays where it is.', 'Storing mid in a best variable is the other common form.', 'Moving the lower bound after a success.'),
      N(35, 'Rules out mid and everything above it.', 'If mid cannot be reached, no larger target can either.', 'hi = mid - 1; lo stays where it is.', 'hi = mid would loop forever in this form.', 'Moving the upper bound after a failure.'),
      N(38, 'Returns lo, the largest target that works.', 'lo and hi met, and lo is always a possible size.', 'lo holds the answer.', 'Returning hi is the same value at this point.', 'The end of binary search on the answer.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'About log n probes, each an O(n) greedy pass over the tree; the arrays hold one entry per node.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes and a number k (1 ≤ k < n). Cut exactly k of its edges, which splits it into k + 1 connected pieces. Choose the cuts so that the smallest piece is as large as possible, and return that size. (Nodes here are numbered from 0; the original numbers them from 1.)',
    inputFormat: 'n: the number of nodes. k: the number of edges to cut. edges: n - 1 lines "a b", each an undirected edge of the tree.',
    outputFormat: 'One number: the largest possible size of the smallest piece.',
    intuition: 'Asking "can every piece have at least x nodes?" is much easier than finding the best cuts directly, and the answer is yes for small x and no for large x. To check one x, go bottom-up and cut a piece off the moment it reaches x nodes: cutting later only makes it bigger and leaves less for the rest. Extra pieces are harmless because they can be glued back to a neighbour.',
    bruteForce: 'Try every target from n / (k + 1) downwards with the greedy check: O(n²/k). Trying every set of k edges is far worse: C(n - 1, k) sets.',
    optimal: 'Binary search the target between 1 and n / (k + 1), checking each probe with the greedy bottom-up pass: O(n log n) time, O(n) memory.',
    edgeCases: ['k = n - 1 → every edge is cut, every piece is one node, the answer is 1.', 'A star with k ≥ 2 → most cuts isolate one leaf, so the answer is 1.', 'A long path → the answer is n / (k + 1) rounded down.', 'The root\'s leftover piece smaller than the target → it is merged into a neighbouring piece, not counted.'],
    mistakes: ['Requiring exactly k + 1 pieces in the check instead of at least k + 1.', 'Counting the root\'s leftover piece even when it is smaller than the target.', 'Rounding mid down in the "last true" binary search, which loops forever.', 'Recursing on a 100,000-node path, which can overflow the call stack.'],
    hints: ['If every piece can have at least x nodes, can every piece have at least x - 1?', 'For a fixed x, when is the best moment to cut a growing piece off?', 'What should happen to a piece left over at the root that is too small?'],
    interview: 'Name the pattern "binary search on the answer" and argue monotonicity first. Then justify the greedy check: cutting as early as possible never hurts, and surplus pieces can be merged. Mention an iterative post-order to avoid deep recursion.',
  },
  examples: [
    { name: 'Branching tree, k = 1', raw: { n: '6', k: '1', edges: '0 1\n0 2\n2 3\n2 4\n4 5' }, why: 'Cutting 0–2 gives pieces of 2 and 4; probe 2 succeeds and probe 3 fails.' },
    { name: 'A path, k = 2', raw: { n: '9', k: '2', edges: '0 1\n1 2\n2 3\n3 4\n4 5\n5 6\n6 7\n7 8' }, why: 'Three equal pieces of 3; the first probe already succeeds.' },
    { name: 'A star, k = 2', raw: { n: '5', k: '2', edges: '0 1\n0 2\n0 3\n0 4' }, why: 'Every cut isolates one leaf, so the smallest piece is 1 (the fallback return).' },
    { name: 'Every edge cut', raw: { n: '3', k: '2', edges: '0 1\n1 2' }, why: 'k = n - 1: every node is alone and the answer is 1 with no checks at all.' },
    { name: 'Root piece too small', raw: { n: '7', k: '1', edges: '0 1\n1 2\n1 3\n0 4\n4 5\n4 6' }, why: 'Two pieces of 3 are cut off below the root; the root\'s piece of 1 is merged back, and the answer is 3.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 2, 3) : randInt(rand, 4, MAX_N);
    const k = rand() < 0.5 ? randInt(rand, 1, Math.min(2, n - 1)) : randInt(rand, 1, n - 1);
    const label = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      [label[i], label[j]] = [label[j] ?? 0, label[i] ?? 0];
    }
    const lines: string[] = [];
    const path = rand() < 0.3;
    for (let i = 1; i < n; i++) lines.push(`${S(label[i] ?? 0)} ${S(label[path ? i - 1 : randInt(rand, 0, i - 1)] ?? 0)}`);
    return { n: S(n), k: S(k), edges: lines.join('\n') };
  },
});
