import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

const MAX_N = 7;

const header = solveNote(
  'counts the ways to colour every node of the tree white or black with no two black nodes joined by an edge, modulo 1,000,000,007',
  'n (nodes 0 to n - 1) and edges (each [u, v], one undirected tree edge)',
  'A plain function over arrays; the tree is held as edge pairs or an adjacency list, no node objects.',
  'Counting valid configurations on a hierarchy: staffing a tree of offices so no two neighbours are both on duty.',
);

const numOf = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Brute force: the tree, with the black nodes of the current colouring settled and the edge being checked marked. */
function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const mask = numOf(v['mask']);
  const black: number[] = [];
  if (mask !== null) for (let k = 0; k < input.n; k++) if (((mask >> k) & 1) === 1) black.push(k);
  const u = numOf(v['u']);
  const w = numOf(v['v']);
  const count = numOf(v['count']);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: null,
    settled: black,
    frontier: [mask === null ? 'no colouring yet' : `colouring ${S(mask)}`, `valid so far ${S(count ?? 0)}`],
    frontierLabel: 'settled nodes are black in this colouring',
    dist: Array.from({ length: input.n }, (): number | null => null),
    edge: u !== null && w !== null ? [u, w] : null,
    treeEdges: [],
  };
}

/** DP: one row per node with its parent and its two counts. */
function dpPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const arr = (k: string): unknown[] => (Array.isArray(v[k]) ? (v[k] as unknown[]) : []);
  const parent = arr('parent');
  const white = arr('white');
  const black = arr('black');
  const order = arr('order');
  const node = numOf(v['node']);
  const rows = Array.from({ length: input.n }, (_, k): string[] => [
    parent[k] === undefined ? '' : S(parent[k]),
    order.includes(k) ? S(order.indexOf(k)) : '',
    white[k] === undefined ? '' : S(white[k]),
    black[k] === undefined ? '' : S(black[k]),
  ]);
  return gridViz(rows, {
    rowLabels: Array.from({ length: input.n }, (_, k) => `node ${S(k)}`),
    colLabels: ['parent', 'BFS position', 'ways if white', 'ways if black'],
    tones: rows.map((r, k) => r.map((c): 'on' | 'muted' | 'plain' => (k === node ? 'on' : c === '' ? 'muted' : 'plain'))),
    current: node === null ? null : [node, 2],
    depsLabel: 'a node\'s two counts cover its whole subtree; children are finished before their parent',
  });
}

export const independentSet = problem<In, number>({
  id: 'independent-set',
  title: 'Independent Set',
  source: restCredit(1216, 'Independent Set', [
    tufPage('independent-set', 'Independent Set'),
    page('AtCoder Educational DP Contest, task P (a similar task)', 'https://atcoder.jp/contests/dp/tasks/dp_p', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t1216'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "u v", together forming one tree (connected, no cycles). Leave empty when n = 1.' },
  ],
  limits: `1–${S(MAX_N)} nodes, numbered from 0, and exactly n - 1 edges forming a tree. (The original numbers nodes from 1 and allows 100,000 of them; seven keep the brute force, which tries all 2^n colourings, short.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} given.`);
    const root = Array.from({ length: n.input }, (_, k) => k);
    const find = (x: number): number => {
      let r = x;
      while (root[r] !== r) r = root[r] ?? r;
      return r;
    };
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different nodes.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      root[ru] = rv;
    }
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]) } };
  },
  oracle({ n, edges }) {
    const adj: number[][] = Array.from({ length: n }, (): number[] => []);
    for (const [a, b] of edges) {
      adj[a ?? 0]!.push(b ?? 0);
      adj[b ?? 0]!.push(a ?? 0);
    }
    const colour: boolean[] = new Array<boolean>(n).fill(false);
    const place = (k: number): number => {
      if (k === n) return 1;
      colour[k] = false;
      let ways = place(k + 1);
      if (adj[k]!.every((m) => m > k || !colour[m])) {
        colour[k] = true;
        ways += place(k + 1);
        colour[k] = false;
      }
      return ways;
    };
    return place(0) % 1_000_000_007;
  },
  format: (o) => S(o),
  pic: dpPic,
  brute: {
    name: 'Try every colouring and check every edge',
    idea: 'Each of the n nodes is white or black, so there are 2^n colourings; number them 0 to 2^n - 1 and read bit k as the colour of node k. A colouring is valid when no edge has both ends black. Count the valid ones. Exponential, so only tiny trees.',
    watch: ['count', 'mask', 'ok', 'u', 'v'],
    pic: treePic,
    listing: `function solve({ n, edges }) {
  let count = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    let ok = true;
    for (const [u, v] of edges) {
      if (((mask >> u) & 1) === 1 && ((mask >> v) & 1) === 1) {
        ok = false;
        break;
      }
    }
    if (ok) {
      count++;
    }
  }
  return count % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Starts the number of valid colourings at zero.', 'Each colouring that passes the edge check adds one to this count.', 'A plain counter, increased inside the loop below.', 'Collecting the colourings in a list would cost memory for no benefit.', 'Counting how many candidates pass a test.'),
      N(3, 'Walks through every colouring, numbered 0 to 2^n - 1.', 'Every node has two choices, so the colourings are exactly the n-bit numbers.', 'Bit k of mask is 1 when node k is black; 1 << n is 2^n.', 'Recursion over nodes would list the same colourings in a different order.', 'Enumerating all subsets of a small set with a bitmask.'),
      N(4, 'Assumes this colouring is valid until an edge proves otherwise.', 'A single bad edge is enough to reject it, so the default is to accept.', 'ok is set to true at the start of each colouring.', 'Counting bad edges would also work but needs every edge checked.', 'A flag that a search can clear early.'),
      N(5, 'Takes each edge, with its two end nodes u and v.', 'Only an edge can break the rule, so every edge must be looked at.', 'Destructuring [u, v] gives the two node numbers of the edge.', 'Checking every pair of nodes would also test pairs that are not joined.', 'Validating a choice against every constraint.'),
      N(6, 'Checks whether both ends of this edge are black.', 'Two black nodes joined by an edge are exactly what the rule forbids.', '(mask >> u) & 1 reads bit u, the colour of node u; the same for v.', 'Reading the bits is cheaper than building an array of colours.', 'Testing membership of an element in a bitmask subset.'),
      N(7, 'Marks this colouring as invalid.', 'An edge with two black ends breaks the rule, so this colouring does not count.', 'ok becomes false and stays false for this mask.', 'Returning early is impossible here, since the other masks still need checking.', 'Recording that a candidate failed a test.'),
      N(8, 'Stops checking edges for this colouring.', 'One broken edge already decides it; the rest cannot change the answer.', 'break leaves the inner loop over edges only.', 'Checking the remaining edges would waste steps on a rejected colouring.', 'Cutting a check short once the result is known.'),
      N(11, 'Checks whether the colouring survived every edge.', 'Only colourings with no two black neighbours are counted.', 'ok is still true only if no edge failed.', 'Counting inside the edge loop would count partial checks.', 'Acting on the result of a full validation.'),
      N(12, 'Counts one more valid colouring.', 'This colouring kept every edge from having two black ends.', 'count grows by one.', 'Adding the mask itself would compute something unrelated.', 'Tallying passing candidates.'),
      N(15, 'Returns the count modulo 1,000,000,007.', 'The real count can be astronomically large, so the answer is asked modulo this prime.', 'For seven nodes the count is at most 128, so the modulo changes nothing here.', 'The optimal version must take the modulo at every step, not just here.', 'Reporting a count that would overflow fixed-width integers.'),
    ],
    complexity: { time: 'O(2^n * n)', space: 'O(1)', reason: 'There are 2^n colourings and each is checked against up to n - 1 edges; only a few counters are kept.' },
  },
  optimal: {
    name: 'Tree DP: ways if white and ways if black, leaves to root',
    idea: 'For each node keep two counts over its subtree: colourings with the node white, and with it black. A white node allows each child either colour, so multiply (white + black) over the children; a black node forces every child white, so multiply the children\'s white counts. Process nodes children-first by walking a BFS order backwards, then add the root\'s two counts.',
    watch: ['order', 'parent', 'white', 'black', 'node', 'p'],
    listing: `function solve({ n, edges }) {
  const MOD = 1000000007;
  function mulMod(x, y) {
    return Number((BigInt(x) * BigInt(y)) % BigInt(MOD));
  }
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  for (let i = 0; i < order.length; i++) {
    const node = order[i];
    for (const next of adj[node]) {
      if (next !== parent[node] && next !== 0) {
        parent[next] = node;
        order.push(next);
      }
    }
  }
  const white = new Array(n).fill(1);
  const black = new Array(n).fill(1);
  for (let i = n - 1; i >= 0; i--) {
    const node = order[i];
    const p = parent[node];
    if (p >= 0) {
      white[p] = mulMod(white[p], (white[node] + black[node]) % MOD);
      black[p] = mulMod(black[p], white[node]);
    }
  }
  return (white[0] + black[0]) % MOD;
}`,
    notes: [
      header,
      N(2, 'Names the modulus, 1,000,000,007.', 'Counts grow exponentially with n, so every product is reduced modulo this prime.', 'A named constant used by every multiplication below.', 'Writing the number inline in several places invites a typo.', 'Counting problems whose answer is asked modulo a large prime.'),
      N(3, 'Enters mulMod, which multiplies two counts modulo MOD.', 'Two counts below MOD can multiply to about 10^18, past exact JavaScript numbers.', 'x and y are the two counts to multiply.', 'In C++ or Java a 64-bit long holds the product; JavaScript needs BigInt.', 'Safe modular multiplication in a language with 53-bit exact integers.'),
      N(4, 'Returns x times y modulo MOD, computed exactly.', 'The product is formed in BigInt so no digits are lost before the modulo.', 'BigInt multiplies exactly; Number turns the small remainder back.', 'x * y % MOD in plain numbers would round large products and give wrong answers.', 'Any modular product that could exceed 2^53.'),
      N(6, 'Creates an empty list of neighbours for every node.', 'The walk below needs each node\'s neighbours, not the raw edge list.', 'Array.from builds n separate empty arrays.', 'new Array(n).fill([]) would share one array between all nodes: a classic bug.', 'Turning an edge list into an adjacency list.'),
      N(7, 'Takes each edge with its two ends u and v.', 'Every edge must be recorded at both of its ends.', 'Destructuring [u, v] reads the edge\'s two node numbers.', 'Iterating by index would work but reads less clearly.', 'Building a graph from its edges.'),
      N(8, 'Records v as a neighbour of u.', 'The tree is undirected, so u can reach v.', 'push adds v to u\'s list.', 'Storing only one direction would hide children from the walk.', 'Adding one side of an undirected edge.'),
      N(9, 'Records u as a neighbour of v.', 'The other direction of the same undirected edge.', 'push adds u to v\'s list.', 'Skipping this would make some nodes unreachable from the root.', 'Adding the second side of an undirected edge.'),
      N(11, 'Marks every node as having no parent yet.', 'The walk fills in parents, and -1 also marks the root.', 'fill(-1) sets all n entries; node 0 keeps -1 as the root.', 'Using 0 for "none" would clash with node 0.', 'Rooting a tree before a bottom-up DP.'),
      N(12, 'Starts the BFS order with node 0, the chosen root.', 'Any node can be the root of an unrooted tree; 0 always exists.', 'order doubles as the BFS queue and the record of the visiting order.', 'A recursive DFS gives a valid order too but can overflow the stack for 100,000 nodes.', 'Breadth-first search that keeps its visiting order.'),
      N(13, 'Takes the next position of the order, while it keeps growing.', 'Every node is added to order exactly once, and each must be expanded.', 'i reads the queue from the front; order.length grows as children are pushed.', 'A separate queue with shift() would cost more for large trees.', 'Array-as-queue breadth-first search.'),
      N(14, 'Reads the node at that position.', 'Its neighbours other than its parent are its children.', 'order[i] is the node being expanded.', 'Reading order[i] twice would also work, but a name is clearer.', 'Naming the current item of a traversal.'),
      N(15, 'Looks at each neighbour of the node.', 'Children are the neighbours that are not the parent.', 'adj[node] lists every node joined to this one.', 'Scanning all edges each time would be quadratic.', 'Expanding a node in a graph traversal.'),
      N(16, 'Checks that this neighbour is not the parent and not the root.', 'Going back to the parent (or to the root) would visit a node twice.', 'parent[node] is where we came from; node 0 has no parent but was visited first.', 'A visited array would do the same at the cost of another list.', 'Avoiding the edge back to the parent in a tree walk.'),
      N(17, 'Records node as the parent of this child.', 'The DP sends each child\'s counts to its parent.', 'parent[next] stores the node that discovered it.', 'Recomputing the parent later would need another search.', 'Building parent links while rooting a tree.'),
      N(18, 'Adds the child to the end of the order.', 'It will be expanded later, and it appears after its parent.', 'push grows order, which keeps the loop running.', 'Adding it at the front would give a DFS-like order, also children after parents.', 'Queueing the next nodes of a BFS.'),
      N(22, 'Gives every node one way when it is white.', 'A node with no children has exactly one colouring per colour; children multiply in later.', 'All entries start at 1, the identity for multiplication.', 'Starting at 0 would make every product 0.', 'Initialising product accumulators.'),
      N(23, 'Gives every node one way when it is black.', 'A black leaf is one valid colouring of its one-node subtree.', 'All entries start at 1, ready to be multiplied by children\'s counts.', 'Separate arrays keep the two cases readable.', 'Two-state DP on trees: take or skip a node.'),
      N(24, 'Walks the BFS order backwards, from the last node to the root.', 'In reverse BFS order every child comes before its parent.', 'i runs from n - 1 down to 0.', 'Recursion would give the same children-first order but risks a deep stack.', 'Bottom-up DP on a tree without recursion.'),
      N(25, 'Reads the node at this position.', 'Its subtree is already finished, so its counts are final.', 'order[i] is the node to pass upwards.', 'Walking the nodes by number would not guarantee children first.', 'Naming the current item of a traversal.'),
      N(26, 'Looks up the node\'s parent.', 'The finished counts are folded into the parent\'s counts.', 'parent[node] is -1 only for the root.', 'Storing children lists instead would also work.', 'Passing a subtree\'s result up to its parent.'),
      N(27, 'Checks that the node has a parent, so it is not the root.', 'The root has nobody to pass its counts to.', 'p is -1 only for node 0.', 'Walking only to index 1 would also skip the root.', 'Skipping the root in a bottom-up pass.'),
      N(28, 'Multiplies the parent\'s white count by the child\'s white plus black.', 'A white parent allows the child either colour, and subtrees choose independently.', 'The child\'s two counts are added, then multiplied in with mulMod.', 'Adding instead of multiplying would count wrong: independent choices multiply.', 'Combining independent subtrees by the product rule.'),
      N(29, 'Multiplies the parent\'s black count by the child\'s white count only.', 'A black parent forces every child to be white.', 'Only white[node] is a legal choice for this child, so only it multiplies in.', 'Using white + black here would let two black nodes touch.', 'Encoding a "no two adjacent" rule in a tree DP.'),
      N(32, 'Returns the root\'s white and black counts added, modulo MOD.', 'Every valid colouring has the root either white or black, never both.', 'The two finished counts at node 0 cover the whole tree.', 'Returning the larger of the two would answer a different question.', 'Reading the answer from the root of a tree DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The walk and the backward pass each visit every node and edge a constant number of times; the lists hold n entries.' },
  },
  teaching: {
    statement: 'A tree has n nodes joined by n - 1 edges. Colour every node white or black so that no edge joins two black nodes (the black nodes form an independent set). Count how many such colourings there are, modulo 1,000,000,007.',
    inputFormat: `n: the number of nodes, 1 to ${S(MAX_N)} here, numbered 0 to n - 1. edges: n - 1 lines "u v", each an edge of the tree.`,
    outputFormat: 'One whole number: the number of valid colourings modulo 1,000,000,007.',
    intuition: 'Root the tree. Whether a node may be black depends only on its parent, so describe each subtree by two numbers: its colourings when its top node is white and when it is black. Subtrees of different children never interact, so their counts multiply.',
    bruteForce: 'Try all 2^n colourings as bitmasks and keep the ones where no edge has two black ends. Correct but exponential: hopeless for 100,000 nodes.',
    optimal: 'BFS from node 0 to get parents and an order; walk the order backwards. For a child c of p: white[p] *= white[c] + black[c], black[p] *= white[c], all modulo the prime. The answer is white[0] + black[0]. O(n) time and space.',
    edgeCases: ['n = 1: one node and no edges, so 2 colourings (white or black).', 'A path of two nodes: 3 colourings, since only both-black is forbidden.', 'A star (one centre, many leaves): 2^(n-1) + 1 colourings.', 'n up to 100,000: the brute force is far too slow and deep recursion may overflow the stack, so the walk is iterative.', 'The input is always one connected tree; an edge list that is disconnected or has a cycle is refused.'],
    mistakes: ['Adding the children\'s counts instead of multiplying them: choices in different subtrees are independent.', 'Letting a black parent take the child\'s black count, which allows two black neighbours.', 'Forgetting the modulo inside the products, or multiplying two values near 10^9 in a type that cannot hold 10^18.'],
    hints: ['If you knew the colour of a node, what would each child be allowed to be?', 'What two numbers about a subtree would let its parent finish its own count?', 'In which order must the nodes be processed so a child is done before its parent?'],
    interview: 'Say "tree DP with two states per node" and give the two transitions. Mention rooting the tree, processing children before parents (post-order, or reverse BFS to avoid recursion depth), and the 64-bit product before the modulo.',
  },
  examples: [
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest case: one node can be white or black, so the answer is 2.' },
    { name: 'Path of four', raw: { n: '4', edges: '0 1\n1 2\n2 3' }, why: 'A path where the counts pass along one chain; 8 colourings are valid.' },
    { name: 'Star', raw: { n: '5', edges: '0 1\n0 2\n0 3\n0 4' }, why: 'A centre with four leaves: the centre white gives 16, black gives 1, so 17.' },
    { name: 'Branching tree', raw: { n: '6', edges: '1 0\n1 2\n1 3\n3 4\n3 5' }, why: 'Edges listed in mixed directions and a root that is a leaf, so the rooting matters.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : rand() < 0.8 ? randInt(rand, 3, 6) : MAX_N;
    const lines: string[] = [];
    for (let k = 1; k < n; k++) {
      const p = randInt(rand, 0, k - 1);
      lines.push(rand() < 0.5 ? `${S(p)} ${S(k)}` : `${S(k)} ${S(p)}`);
    }
    return { n: S(n), edges: lines.join('\n') };
  },
});
