import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
  readonly nums: number[];
}

const MAX_N = 8;
const MAX_V = 500;

const header = solveNote(
  'returns how many (node, ancestor) pairs have values whose product is a perfect square',
  'n (nodes 0 to n - 1, rooted at 0), edges (each [u, v]) and nums (one positive value per node)',
  'Plain functions with an adjacency list; the recursion mirrors the root-to-leaf paths.',
  'Matching records along a chain of command that share the same "square-free signature".',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const core = Array.isArray(v['core']) ? (v['core'] as unknown[]) : [];
  const shown = core.length === input.n ? core : input.nums;
  const x = num(v['node']) ?? num(v['v']) ?? num(v['x']);
  const a = num(v['a']);
  const y = num(v['next']) ?? num(v['y']);
  const parent = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([p, q]) => ({ u: p ?? 0, v: q ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: a !== null && a >= 0 ? [a] : [],
    frontier: v['count'] instanceof Map ? [...(v['count'] as Map<number, number>)].filter(([, c]) => c > 0).map(([k, c]) => `${S(k)} ×${S(c)}`) : [],
    frontierLabel: core.length === input.n ? 'signatures on the current root path (numbers on nodes are signatures)' : 'numbers on nodes are their values',
    dist: Array.from({ length: input.n }, (_, k): number | null => {
      const z = shown[k];
      return typeof z === 'number' ? z : null;
    }),
    edge: x !== null && y !== null ? [x, y] : x !== null && a !== null && a >= 0 ? [x, a] : null,
    treeEdges: parent.flatMap((p, k) => (typeof p === 'number' && p >= 0 ? [[p, k] as const] : [])),
  };
}

export const sumOfPerfectSquareAncestors = problem<In, number>({
  id: 'sum-of-perfect-square-ancestors',
  title: 'Sum of Perfect Square Ancestors',
  source: restCredit(1344, 'Sum of Perfect Square Ancestors', [tufPage('sum-of-perfect-square-ancestors', 'Sum of Perfect Square Ancestors')]),
  family: 'tree',
  catalogueIds: ['t1344'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1; node 0 is the root.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "u v" forming one tree. Leave empty when n = 1.' },
    { name: 'nums', label: 'Values', hint: `n whole numbers from 1 to ${S(MAX_V)}, separated by commas: node k's value.` },
  ],
  limits: `1–${S(MAX_N)} nodes, n - 1 edges forming a tree rooted at 0, values 1 to ${S(MAX_V)}. (The original allows 100,000 nodes and values up to 100,000; small values keep the factor loop short enough to watch.)`,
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
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!a.ok) return a;
    if (a.input.length !== n.input) return err('nums', `Give exactly one value per node: ${S(n.input)} expected, ${S(a.input.length)} given.`);
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]), nums: a.input } };
  },
  oracle({ n, edges, nums }) {
    const INF = 1e9;
    const d = Array.from({ length: n }, (_, p) => Array.from({ length: n }, (_, q): number => (p === q ? 0 : INF)));
    for (const [p, q] of edges) {
      d[p ?? 0]![q ?? 0] = 1;
      d[q ?? 0]![p ?? 0] = 1;
    }
    for (let m = 0; m < n; m++) for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) d[p]![q] = Math.min(d[p]![q]!, d[p]![m]! + d[m]![q]!);
    const evenExponents = (value: number): boolean => {
      let rest = value;
      for (let f = 2; f <= rest; f++) {
        let e = 0;
        while (rest % f === 0) {
          rest /= f;
          e++;
        }
        if (e % 2 === 1) return false;
      }
      return true;
    };
    let total = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const onRootPath = j !== i && d[0]![j]! + d[j]![i]! === d[0]![i]!;
        if (onRootPath && evenExponents((nums[i] ?? 1) * (nums[j] ?? 1))) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic: treePic,
  brute: {
    name: 'Walk up from every node and test each product',
    idea: 'Find every node\'s parent with a BFS from the root. Then, for each node, climb parent by parent to the root and test whether its value times the ancestor\'s value is a perfect square (round the square root and square it back). A deep tree makes this O(n²).',
    watch: ['adj', 'u', 'w', 'parent', 'queue', 'h', 'x', 'y', 'total', 'v', 'a', 'p', 'r'],
    listing: `function solve({ n, edges, nums }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, w] of edges) {
    adj[u].push(w);
    adj[w].push(u);
  }
  const parent = Array(n).fill(-1);
  const queue = [0];
  for (let h = 0; h < queue.length; h++) {
    const x = queue[h];
    for (const y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        queue.push(y);
      }
    }
  }
  let total = 0;
  for (let v = 1; v < n; v++) {
    for (let a = parent[v]; a !== -1; a = parent[a]) {
      const p = nums[v] * nums[a];
      const r = Math.round(Math.sqrt(p));
      if (r * r === p) {
        total++;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'The BFS needs each node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, w] in turn.', 'Both ends must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list.'),
      N(4, 'Adds w to u\'s neighbour list.', 'From u the search can step to w.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an edge.'),
      N(5, 'Adds u to w\'s neighbour list.', 'The input edges are not directed.', 'push on the other end\'s list.', 'Leaving it out would hide some nodes from the root.', 'Recording the other direction.'),
      N(7, 'Creates parent, every node\'s parent toward root 0 (-1 = none yet).', 'Climbing parents lists a node\'s ancestors.', 'An array of n entries set to -1.', 'Storing the full ancestor list per node would cost O(n²) memory.', 'Rooting an undirected tree.'),
      N(8, 'Starts the BFS queue with the root, node 0.', 'Parents are discovered outward from the root.', 'An array read with a moving head index.', 'A recursive DFS sets the same parents.', 'Starting a breadth-first search.'),
      N(9, 'Moves the head h to the next waiting node.', 'Each node is expanded once.', 'Stops when h passes the end of the queue.', 'shift() would cost O(n) per call.', 'The main loop of a BFS.'),
      N(10, 'Reads that node as x.', 'Its children are about to be found.', 'queue[h] is the node at the head.', 'Writing queue[h] each time reads worse.', 'Dequeuing in a BFS.'),
      N(11, 'Visits each neighbour y of x.', 'Every neighbour except x\'s parent is x\'s child.', 'for...of over x\'s neighbour list.', 'Scanning every edge would be slower.', 'Expanding a node in a tree search.'),
      N(12, 'Skips x\'s own parent.', 'In a tree every other neighbour is new.', 'Compares y with parent[x] (-1 for the root, which matches nothing).', 'A visited array also works.', 'Avoiding the way back in a tree BFS.'),
      N(13, 'Records x as y\'s parent.', 'y was reached from x, one step further from the root.', 'A plain assignment into parent.', 'A depth array could be filled at the same time.', 'Building a parent pointer tree.'),
      N(14, 'Adds y to the queue.', 'Its own children will be found in turn.', 'push appends to the queue.', 'A stack would give a DFS order with the same parents.', 'Enqueuing in a BFS.'),
      N(18, 'Starts total, the number of qualifying pairs, at 0.', 'Every node adds its count of matching ancestors.', 'A plain counter.', 'Collecting the pairs would cost memory the answer does not need.', 'Summing counts over nodes.'),
      N(19, 'Takes each node v other than the root.', 'The root has no ancestors, so it adds nothing.', 'v runs from 1 to n - 1.', 'Starting at 0 would just do nothing for the root.', 'Looping over every node.'),
      N(20, 'Climbs from v\'s parent a up to the root.', 'These are exactly v\'s ancestors.', 'a follows parent pointers until -1 (above the root).', 'Precomputing depths lets the climb be cut short, but not avoided.', 'Walking a root path with parent pointers.'),
      N(21, 'Multiplies v\'s value by ancestor a\'s value into p.', 'The pair counts when this product is a perfect square.', 'A plain product; up to 10^10 in the original, still exact in JavaScript.', 'In a 32-bit int the product would overflow.', 'Forming the quantity to test.'),
      N(22, 'Rounds the square root of p to the nearest whole number r.', 'If p is a square, r is its exact root.', 'Math.sqrt then Math.round absorbs floating-point error.', 'Math.floor could land one below on a near-miss like 48.9999.', 'Integer square-root test.'),
      N(23, 'Checks whether r squared gives back p exactly.', 'Only then is p a perfect square.', 'Integer multiplication and comparison.', 'Comparing Math.sqrt(p) % 1 with 0 risks floating-point error.', 'Verifying a perfect square.'),
      N(24, 'Counts this (node, ancestor) pair.', 'Its product is a perfect square.', 'total goes up by one.', 'Recording the pair would only matter if the pairs were asked for.', 'Tallying successes.'),
      N(28, 'Returns the total over all nodes.', 'Every node has checked every ancestor.', 'total is 0 for a single node.', 'In Java or C++ use a 64-bit long for large inputs.', 'The end of a nested count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'A path-shaped tree gives node k about k ancestors to test, n²/2 tests in all; parent, queue and adjacency take O(n).' },
  },
  optimal: {
    name: 'Square-free signatures counted along the root path',
    idea: 'Two numbers multiply to a perfect square exactly when they have the same square-free part (the product of the primes that appear an odd number of times). Compute that signature for every value, then DFS from the root keeping a count of the signatures on the current path; each node adds the count of its own signature before joining the path.',
    watch: ['adj', 'u', 'w', 'core', 'value', 'x', 'k', 'f', 'count', 'total', 'node', 'from', 'key', 'next'],
    listing: `function solve({ n, edges, nums }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, w] of edges) {
    adj[u].push(w);
    adj[w].push(u);
  }
  const core = [];
  for (const value of nums) {
    let x = value;
    let k = 1;
    for (let f = 2; f * f <= x; f++) {
      while (x % (f * f) === 0) {
        x /= f * f;
      }
      if (x % f === 0) {
        x /= f;
        k *= f;
      }
    }
    core.push(k * x);
  }
  const count = new Map();
  let total = 0;
  function walk(node, from) {
    const key = core[node];
    total += count.get(key) ?? 0;
    count.set(key, (count.get(key) ?? 0) + 1);
    for (const next of adj[node]) {
      if (next !== from) {
        walk(next, node);
      }
    }
    count.set(key, count.get(key) - 1);
  }
  walk(0, -1);
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'The DFS needs each node\'s neighbours.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Takes each edge [u, w] in turn.', 'Both ends must learn about each other.', 'Array destructuring of the pair.', 'Reading e[0] and e[1] gives the same values.', 'Reading an edge list.'),
      N(4, 'Adds w to u\'s neighbour list.', 'From u the walk can step to w.', 'push appends to the list.', 'A Set per node adds nothing for a tree.', 'Recording one direction of an edge.'),
      N(5, 'Adds u to w\'s neighbour list.', 'The input edges are not directed.', 'push on the other end\'s list.', 'Leaving it out would hide some nodes from the root.', 'Recording the other direction.'),
      N(7, 'Creates core, each node\'s square-free signature.', 'a × b is a perfect square exactly when a and b have the same signature.', 'Filled in node order by the loop below.', 'A smallest-prime-factor sieve computes signatures faster for 10^5 values.', 'Reducing numbers to a canonical key.'),
      N(8, 'Takes each node\'s value in turn.', 'Every value needs its signature.', 'for...of over nums, in node order.', 'An index loop gives the same order.', 'Transforming every input value.'),
      N(9, 'Copies the value into x, which will be divided down.', 'Squares are stripped out of x step by step.', 'A working copy; value itself stays for the picture.', 'Dividing value directly would lose it.', 'A working copy for factorisation.'),
      N(10, 'Starts k at 1, the product of the odd-exponent primes found so far.', 'Those primes form the signature.', 'Multiplied by each prime that is left over once.', 'Keeping a list of primes and multiplying at the end is the same.', 'Accumulating a product.'),
      N(11, 'Tries each factor f while f² can still divide x.', 'Any prime factor larger than √x appears at most once and is left in x.', 'f runs up from 2; the bound shrinks as x shrinks.', 'Trying only primes is faster but needs a prime list.', 'Trial division up to the square root.'),
      N(12, 'Checks whether f² still divides x.', 'Pairs of the same prime cancel out of the signature.', 'x % (f * f) === 0.', 'Counting the full exponent and testing it mod 2 is the same.', 'Removing square factors.'),
      N(13, 'Divides f² out of x.', 'A square factor does not change whether a product is square.', 'x /= f * f stays a whole number since f² divides x.', 'Dividing by f twice is the same.', 'Stripping squares.'),
      N(15, 'Checks whether one more f divides x.', 'After the pairs are gone, a leftover f means an odd exponent.', 'Tests x % f === 0 for a remainder.', 'Composite f never divides here, since its primes were already removed.', 'Detecting an odd exponent.'),
      N(16, 'Divides that single f out of x.', 'It moves into the signature k instead.', 'x /= f leaves a whole number.', 'Leaving it in x would break the loop bound.', 'Moving a factor to the result.'),
      N(17, 'Multiplies f into the signature k.', 'f appears an odd number of times in the value.', 'k *= f grows the signature.', 'Recording the prime in a list also works.', 'Building the square-free part.'),
      N(20, 'Saves the signature: k times whatever is left of x.', 'The leftover x is 1 or one prime larger than √x, with exponent 1.', 'Pushes the product k * x onto core.', 'Forgetting x would drop a large prime like 61 from the signature.', 'Finishing a factorisation.'),
      N(22, 'Creates count, how many nodes on the current root path have each signature.', 'An ancestor matches exactly when its signature equals the node\'s.', 'A Map from signature to count.', 'An array indexed by signature works when values are small.', 'A frequency map over the current path.'),
      N(23, 'Starts total at 0.', 'Each node adds its number of matching ancestors.', 'A plain counter.', 'In Java or C++ use a 64-bit long for large trees.', 'Summing counts over nodes.'),
      N(24, 'Defines walk(node, from), a DFS that keeps count equal to the path above node.', 'When a node is visited, count holds exactly its ancestors\' signatures.', 'Recursion; from is the parent (-1 at the root).', 'An explicit stack with enter/exit events avoids deep recursion.', 'DFS with add-on-enter, remove-on-exit.'),
      N(25, 'Reads the node\'s signature as key.', 'Used for the lookup and the update.', 'Reads core[node] once.', 'Reading core[node] three times works but reads worse.', 'Naming a lookup key.'),
      N(26, 'Adds the number of ancestors with the same signature.', 'Each of them makes a perfect-square product with this node.', 'count.get with ?? 0 for an unseen signature.', 'Looking up before adding the node itself avoids pairing it with itself.', 'Counting matches against the current path.'),
      N(27, 'Puts this node\'s signature on the path.', 'Its descendants count it as an ancestor.', 'Map set of the old count plus one.', 'Adding before the lookup would count the node as its own ancestor.', 'Entering a node on the path.'),
      N(28, 'Visits each neighbour next of the node.', 'Every neighbour except the parent is a child.', 'for...of over the neighbour list.', 'Children lists built in advance would skip the parent test.', 'Expanding a node in a DFS.'),
      N(29, 'Skips the parent.', 'Going back up would loop.', 'Compares next with from.', 'A visited array does the same job.', 'Avoiding the parent in an undirected tree.'),
      N(30, 'Continues the DFS into the child.', 'The child sees the path including this node.', 'A recursive call with node as the parent.', 'An iterative DFS avoids deep recursion for 100,000 nodes.', 'Depth-first traversal.'),
      N(33, 'Takes this node\'s signature off the path.', 'Nodes in other branches are not its descendants.', 'Map set of the count minus one.', 'Copying the map per branch would cost O(n) each time.', 'Backtracking a path state.'),
      N(35, 'Starts the DFS at root 0 with no parent.', 'Ancestors are defined toward node 0.', 'from = -1 matches no node.', 'Rooting anywhere else would change which pairs count.', 'Starting a rooted DFS.'),
      N(36, 'Returns the total of matching pairs.', 'Every node has been visited with its full ancestor path counted.', 'total holds the sum over all nodes.', 'Root 0 contributes 0, so including it changes nothing.', 'The end of a DFS count.'),
    ],
    complexity: { time: 'O(n · √V)', space: 'O(n)', reason: 'Trial division costs O(√V) per value (V the largest value); the DFS visits each node once with O(1) map work; core, count, adj and the recursion are O(n).' },
  },
  teaching: {
    statement: 'A tree has n nodes numbered 0 to n - 1 and is rooted at node 0. Node i holds a positive value nums[i]. The ancestors of a node are the nodes on its path up to the root, not counting itself. For every node, count the ancestors whose value multiplied by the node\'s value is a perfect square, and return the sum of these counts.',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs u v. nums: n positive whole numbers.',
    outputFormat: 'One number: the total count of (node, ancestor) pairs with a perfect-square product.',
    intuition: 'Write each value as (square) × (square-free part). The product of two values is a square exactly when their square-free parts match — the odd prime exponents cancel only against the same primes. So each node just asks: how many nodes on my root path share my square-free part? A DFS that adds a signature on entry and removes it on exit keeps that count ready.',
    bruteForce: 'Climb from every node to the root and test each product with an integer square root: O(n²) on a path-shaped tree.',
    optimal: 'Compute square-free signatures, then one DFS with a count map of signatures on the current path: O(n · √V) for the signatures plus O(n) for the walk.',
    edgeCases: ['n = 1 → the root has no ancestors: 0.', 'Equal values → their product is a square, so they always match.', 'A value of 1 matches every perfect square (its signature is 1).', 'Products up to 10^10 in the original overflow a 32-bit int.'],
    mistakes: ['Counting the node as its own ancestor (updating the map before the lookup).', 'Forgetting to remove the signature when the DFS leaves a node, which lets cousins count as ancestors.', 'Dropping the leftover large prime after trial division (e.g. 2 × 97 → signature 194, not 2).'],
    hints: ['When is a × b a perfect square in terms of the prime factors of a and b?', 'If every value is replaced by a small key, what does a node need to know about its ancestors?'],
    interview: 'Explain the square-free reduction first, then the add-on-enter, remove-on-exit DFS. For 10^5 values mention a smallest-prime-factor sieve, an iterative DFS, and 64-bit totals.',
  },
  examples: [
    { name: 'Matching signatures down one branch', raw: { n: '6', edges: '0 1\n0 2\n1 3\n3 4\n2 5', nums: '2, 8, 3, 18, 5, 12' }, why: '2, 8 and 18 all have signature 2, so they pair along the 0 → 1 → 3 path; 3 and 12 (signature 3) pair on the other branch.' },
    { name: 'One node', raw: { n: '1', edges: '', nums: '7' }, why: 'The root alone has no ancestors: 0.' },
    { name: 'A large leftover prime', raw: { n: '3', edges: '0 1\n1 2', nums: '122, 61, 488' }, why: '122 = 2 × 61 and 488 = 2³ × 61 share signature 122 (61 is left over after trial division); 61 alone matches neither.' },
    { name: 'No square products', raw: { n: '3', edges: '0 1\n0 2', nums: '6, 10, 15' }, why: 'Every product (60, 90) has an odd prime exponent: the answer is 0.' },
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
    const cores = [1, 2, 3, 5, 6, 7];
    const nums = Array.from({ length: n }, (): number => {
      if (rand() < 0.3) return randInt(rand, 1, rand() < 0.5 ? 60 : MAX_V);
      const c = cores[randInt(rand, 0, cores.length - 1)] ?? 1;
      const s = randInt(rand, 1, Math.max(1, Math.floor(Math.sqrt(MAX_V / c))));
      return c * s * s;
    });
    return { n: S(n), edges: lines.join('\n'), nums: nums.join(', ') };
  },
});
