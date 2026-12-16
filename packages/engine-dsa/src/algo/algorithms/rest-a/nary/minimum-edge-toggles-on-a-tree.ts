import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
  readonly start: string;
  readonly target: string;
}

const MAX_N = 6;

const header = solveNote(
  'returns the sorted indices of the fewest edges whose toggling turns start into target, or [-1] if no set works',
  'n (nodes 0 to n - 1), edges (each [a, b], indexed from 0), start and target (one 0/1 colour per node)',
  'Plain functions with an adjacency list; the recursion follows the tree.',
  'Switching networks where each switch flips the two devices it joins.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function bits(raw: string | undefined, field: string, n: number): Parsed<string> {
  const text = (raw ?? '').replace(/[\s,]+/g, '');
  if (!/^[01]+$/.test(text)) return err(field, 'Enter a string of 0s and 1s, one per node.');
  if (text.length !== n) return err(field, `Give exactly one colour per node: ${S(n)} expected, ${S(text.length)} given.`);
  return { ok: true, input: text };
}

function treePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const picked = Array.isArray(v['chosen']) ? (v['chosen'] as unknown[]) : Array.isArray(v['picked']) ? (v['picked'] as unknown[]) : [];
  const x = num(v['x']);
  const y = num(v['y']);
  const e = num(v['e']);
  const ends = e !== null && e < input.edges.length ? input.edges[e] : undefined;
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a ?? 0, v: b ?? 0, w: 1 })),
    directed: false,
    current: x,
    settled: [...input.start].flatMap((c, k) => (c !== input.target[k] ? [k] : [])),
    frontier: picked.map((p) => `edge ${S(p)}`),
    frontierLabel: 'edges chosen so far (marked nodes need a colour change)',
    dist: [...input.start].map((c, k): number | null => (c === input.target[k] ? 0 : 1)),
    edge: x !== null && y !== null ? [x, y] : ends !== undefined ? [ends[0] ?? 0, ends[1] ?? 0] : null,
    treeEdges: picked.flatMap((p) => {
      const pe = typeof p === 'number' ? input.edges[p] : undefined;
      return pe === undefined ? [] : [[pe[0] ?? 0, pe[1] ?? 0] as const];
    }),
  };
}

export const minimumEdgeTogglesOnATree = problem<In, number[]>({
  id: 'minimum-edge-toggles-on-a-tree',
  title: 'Minimum Edge Toggles on a Tree',
  source: restCredit(1343, 'Minimum Edge Toggles on a Tree', [tufPage('minimum-edge-toggles-on-a-tree', 'Minimum Edge Toggles on a Tree')]),
  family: 'tree',
  catalogueIds: ['t1343'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines of "a b" forming one tree. Line 1 is edge 0, line 2 is edge 1, and so on.' },
    { name: 'start', label: 'Start colours', hint: 'n characters, each 0 or 1: node k\'s colour now.' },
    { name: 'target', label: 'Target colours', hint: 'n characters, each 0 or 1: node k\'s wanted colour.' },
  ],
  limits: `2–${S(MAX_N)} nodes, n - 1 edges forming a tree, start and target of length n. (The original allows 100,000 nodes; six keep the try-every-edge-set version within the step budget.)`,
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
    const s = bits(raw['start'], 'start', n.input);
    if (!s.ok) return s;
    const t = bits(raw['target'], 'target', n.input);
    if (!t.ok) return t;
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => [u, v]), start: s.input, target: t.input } };
  },
  oracle({ n, edges, start, target }) {
    const wrong = [...start].map((c, k): number => (c === target[k] ? 0 : 1));
    const degree = Array.from({ length: n }, (): number => 0);
    for (const [a, b] of edges) {
      degree[a ?? 0] = (degree[a ?? 0] ?? 0) + 1;
      degree[b ?? 0] = (degree[b ?? 0] ?? 0) + 1;
    }
    const gone = new Set<number>();
    const used = new Set<number>();
    const toggled: number[] = [];
    while (gone.size < n - 1) {
      const leaf = degree.findIndex((d, k) => d === 1 && !gone.has(k));
      const idx = edges.findIndex(([a, b], k) => !used.has(k) && (a === leaf || b === leaf));
      const pair = edges[idx] ?? [0, 0];
      const other = pair[0] === leaf ? (pair[1] ?? 0) : (pair[0] ?? 0);
      if (wrong[leaf] === 1) {
        wrong[leaf] = 0;
        wrong[other] = (wrong[other] ?? 0) ^ 1;
        toggled.push(idx);
      }
      used.add(idx);
      gone.add(leaf);
      degree[leaf] = 0;
      degree[other] = (degree[other] ?? 0) - 1;
    }
    if (wrong.some((w) => w === 1)) return [-1];
    return toggled.sort((p, q) => p - q);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: treePic,
  brute: {
    name: 'Try every set of edges',
    idea: 'Each edge is either toggled once or not at all (toggling it twice changes nothing). Try all 2^(n - 1) sets of edges, apply each set\'s flips, and keep the smallest set that turns start into target. None working means [-1].',
    watch: ['m', 'best', 'mask', 'flip', 'picked', 'e', 'ok', 'v'],
    listing: `function solve({ n, edges, start, target }) {
  const m = edges.length;
  let best = null;
  for (let mask = 0; mask < (1 << m); mask++) {
    const flip = Array(n).fill(0);
    const picked = [];
    for (let e = 0; e < m; e++) {
      if ((mask >> e) & 1) {
        flip[edges[e][0]] ^= 1;
        flip[edges[e][1]] ^= 1;
        picked.push(e);
      }
    }
    let ok = true;
    for (let v = 0; v < n; v++) {
      if ((Number(start[v]) ^ flip[v]) !== Number(target[v])) {
        ok = false;
        break;
      }
    }
    if (ok && (best === null || picked.length < best.length)) {
      best = picked;
    }
  }
  return best === null ? [-1] : best;
}`,
    notes: [
      header,
      N(2, 'Sets m, the number of edges (always n - 1).', 'Each edge gets one bit of the mask.', 'Reads edges.length once.', 'Using n - 1 directly is the same for a tree.', 'Sizing a subset enumeration.'),
      N(3, 'Starts best as null: no working set found yet.', 'null also signals the impossible case at the end.', 'Replaced by the first working set.', 'An empty array would be confused with the real answer "toggle nothing".', 'A sentinel for "not found".'),
      N(4, 'Tries every subset of edges as a bit mask.', 'Toggling an edge twice undoes it, so each edge is used 0 or 1 times.', 'mask runs from 0 to 2^m - 1; bit e set means edge e is toggled.', 'Recursion choosing in/out per edge lists the same subsets.', 'Brute-force subset enumeration with bit masks.'),
      N(5, 'Creates flip, how many times (mod 2) each node is flipped.', 'Only the parity of flips matters for a 0/1 colour.', 'An array of n zeros.', 'Copying start and flipping characters works too, but is slower.', 'Tracking parity per node.'),
      N(6, 'Creates picked, the edge indices in this subset.', 'The answer is a list of edge indices.', 'An empty array filled in increasing order.', 'Rebuilding the list from best\'s mask at the end also works.', 'Collecting the chosen items.'),
      N(7, 'Walks over every edge index e.', 'Each bit of the mask says whether edge e is in the set.', 'e runs from 0 to m - 1.', 'Iterating only the set bits is faster but harder to read.', 'Decoding a bit mask.'),
      N(8, 'Checks whether edge e is in this subset.', 'Only toggled edges flip their endpoints.', 'Shift the mask right by e and keep the lowest bit.', 'mask & (1 << e) is the same test.', 'Testing one bit of a mask.'),
      N(9, 'Flips the first endpoint of edge e.', 'Toggling an edge flips both its ends.', 'XOR with 1 switches between 0 and 1.', 'Adding 1 and taking % 2 later is equivalent.', 'Parity updates with XOR.'),
      N(10, 'Flips the second endpoint of edge e.', 'Both ends change colour.', 'XOR with 1 again, on the other endpoint.', 'Forgetting it would model a vertex flip, not an edge toggle.', 'Parity updates with XOR.'),
      N(11, 'Records edge e as chosen.', 'The answer lists the toggled edges.', 'push keeps them in increasing order because e increases.', 'Sorting afterwards would be needed if edges were taken out of order.', 'Building the output list.'),
      N(14, 'Assumes this subset works until a node disagrees.', 'One wrong node rules the subset out.', 'A boolean flag set to true.', 'Counting wrong nodes gives the same verdict.', 'Proving a property by looking for a counterexample.'),
      N(15, 'Walks over every node v.', 'Every node must end on its target colour.', 'v runs from 0 to n - 1.', 'Comparing whole strings needs the flipped string built first.', 'Checking a condition at every position.'),
      N(16, 'Checks whether node v ends on the wrong colour.', 'Its start colour flipped flip[v] times must equal its target.', 'Number turns the character into 0 or 1; XOR applies the flips.', 'Comparing characters directly would need the flip as a character too.', 'Verifying one position.'),
      N(17, 'Marks this subset as failing.', 'Node v ends on the wrong colour.', 'The flag becomes false.', 'Counting failures would keep scanning for nothing.', 'Recording a counterexample.'),
      N(18, 'Stops checking this subset.', 'One wrong node is enough to reject it.', 'break leaves the node loop early.', 'Checking the rest changes nothing.', 'Early exit once a verdict is known.'),
      N(21, 'Checks whether this subset works and is smaller than the best so far.', 'The fewest toggles are wanted.', 'best === null accepts the first working subset.', 'In a tree at most one subset works, so the size test is only a safeguard.', 'Keeping the best candidate.'),
      N(22, 'Keeps this subset as the best.', 'It is the smallest working set so far.', 'Stores the picked array.', 'Storing the mask and decoding later works too.', 'Updating a running best.'),
      N(25, 'Returns the best set, or [-1] if none worked.', 'Every subset of edges has been tried.', 'null means no subset reached the target.', 'Throwing an error would not match the required output.', 'The end of a subset search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'All 2^(n - 1) edge subsets are tried, each applied and checked in O(n); one flip array and one list are live at a time.' },
  },
  optimal: {
    name: 'Subtree parity: toggle an edge when the part below it is odd',
    idea: 'Root the tree at 0. Cutting the edge above node x splits off x\'s subtree; only that edge can change the subtree\'s count of wrong nodes by an odd amount. So the edge must be toggled exactly when the subtree holds an odd number of wrong nodes. If the whole tree holds an odd number, nothing works.',
    watch: ['adj', 'e', 'chosen', 'x', 'from', 'need', 'y', 'sub', 'rest'],
    listing: `function solve({ n, edges, start, target }) {
  const adj = Array.from({ length: n }, () => []);
  for (let e = 0; e < edges.length; e++) {
    adj[edges[e][0]].push([edges[e][1], e]);
    adj[edges[e][1]].push([edges[e][0], e]);
  }
  const chosen = [];
  function odd(x, from) {
    let need = start[x] === target[x] ? 0 : 1;
    for (const [y, e] of adj[x]) {
      if (y !== from) {
        const sub = odd(y, x);
        if (sub === 1) {
          chosen.push(e);
        }
        need ^= sub;
      }
    }
    return need;
  }
  const rest = odd(0, -1);
  if (rest === 1) {
    return [-1];
  }
  return chosen.sort((p, q) => p - q);
}`,
    notes: [
      header,
      N(2, 'Creates adj, one empty neighbour list per node.', 'The walk needs each node\'s neighbours and the edge index to reach them.', 'Array.from with a factory gives n separate arrays.', 'Array(n).fill([]) would share one array between all nodes.', 'Building an adjacency list.'),
      N(3, 'Walks over every edge by index e.', 'The answer is made of edge indices, so each neighbour entry remembers its edge.', 'e runs from 0 to n - 2.', 'for...of would lose the index.', 'Reading an indexed edge list.'),
      N(4, 'Adds [other end, e] to the first endpoint\'s list.', 'From one end you reach the other through edge e.', 'push of a two-item array.', 'A separate edge-id array per node works as well.', 'Storing labelled edges in an adjacency list.'),
      N(5, 'Adds [first end, e] to the second endpoint\'s list.', 'The tree is undirected.', 'push on the other endpoint\'s list.', 'Leaving it out would hide parts of the tree from the walk.', 'Recording the reverse direction.'),
      N(7, 'Creates chosen, the edges that must be toggled.', 'Filled during the walk.', 'An empty array of edge indices.', 'A boolean per edge plus a final scan also works.', 'Collecting the output.'),
      N(8, 'Defines odd(x, from): the parity of wrong nodes in x\'s subtree.', 'A subtree\'s wrong count can only be fixed by its top edge when it is odd.', 'Post-order recursion; from is x\'s parent (-1 at the root).', 'An explicit stack avoids deep recursion on long paths.', 'Bottom-up parity in a tree.'),
      N(9, 'Starts need with 1 if x itself is the wrong colour, else 0.', 'x counts toward its own subtree.', 'Compares start[x] with target[x].', 'Building a wrong[] array first is equivalent.', 'Seeding a subtree count.'),
      N(10, 'Visits each neighbour y of x, with the edge index e joining them.', 'Children of x add their unfixed parity to x.', 'for...of with array destructuring.', 'Children lists built in advance would skip the parent test.', 'Walking a tree with edge labels.'),
      N(11, 'Skips the parent.', 'The parent edge is decided by x\'s caller.', 'Compares y with from.', 'A visited array does the same job.', 'Avoiding the parent in an undirected tree.'),
      N(12, 'Gets sub, the parity of wrong nodes in y\'s subtree.', 'It decides whether edge e must be toggled.', 'A recursive call on the child y.', 'A precomputed post-order sweep would avoid recursion.', 'Post-order traversal.'),
      N(13, 'Checks whether y\'s subtree has an odd number of wrong nodes.', 'Inside the subtree, edges flip nodes in pairs; only edge e can fix an odd count.', 'Compares sub with 1.', 'Toggling edge e when the count is even would break a matched pair.', 'Deciding an edge from its side\'s parity.'),
      N(14, 'Adds edge e to the toggled set.', 'It fixes y\'s subtree and passes one flip up to x.', 'push of the edge index.', 'Recording the flip on x explicitly is what need ^= sub does next.', 'Choosing a forced edge.'),
      N(16, 'Adds y\'s parity into x\'s.', 'If edge e was toggled, x received a flip; either way x\'s subtree parity includes y\'s.', 'XOR adds parities mod 2.', 'Adding counts and taking % 2 at the end is equivalent.', 'Combining parities with XOR.'),
      N(19, 'Returns the parity of wrong nodes in x\'s subtree.', 'The caller uses it to decide the edge above x.', 'need is always either 0 or 1.', 'Returning the full count would need a % 2 later.', 'Returning a subtree summary.'),
      N(21, 'Runs the walk from root 0 and keeps rest, the whole tree\'s parity.', 'Each toggle changes two colours, so an odd total can never be fixed.', 'odd(0, -1) covers every node.', 'Counting wrong nodes first gives the same check before the walk.', 'Starting a rooted DFS.'),
      N(22, 'Checks whether an odd number of nodes is wrong overall.', 'Every toggle flips two nodes, keeping the parity of the wrong count.', 'Compares rest with 1.', 'Checking before the walk saves work in the impossible case.', 'A parity invariant.'),
      N(23, 'Returns [-1] for the impossible case.', 'No set of edges can reach target.', 'The required marker for "impossible".', 'An empty list would wrongly mean "already equal".', 'Reporting impossibility.'),
      N(25, 'Returns the chosen edges in increasing order.', 'The answer lists edge indices sorted.', 'sort with p - q compares numbers, not text.', 'The default sort would put 10 before 9.', 'Formatting the output.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The walk is O(n); sorting the chosen edge indices costs O(n log n) (a counting pass over 0..n - 2 makes it O(n)).' },
  },
  teaching: {
    statement: 'A tree has n nodes, each coloured 0 or 1, joined by n - 1 numbered edges. Toggling an edge flips the colour of both of its ends. Find the smallest set of edges whose toggling changes the colours from start to target, and return their indices in increasing order. If no set of toggles works, return [-1].',
    inputFormat: 'n: the number of nodes. edges: n - 1 pairs a b; the k-th pair is edge k. start, target: strings of n characters 0/1.',
    outputFormat: 'A sorted list of edge indices, [] if nothing needs toggling, or [-1] if it cannot be done.',
    intuition: 'Toggling an edge twice is the same as not toggling it, so each edge is either used or not. Look at the edge above node x: every other edge either lies inside x\'s subtree (flipping two nodes there) or outside it. So the number of wrong nodes in the subtree changes parity only through that one edge — it must be toggled exactly when the subtree has an odd number of wrong nodes.',
    bruteForce: 'Try every subset of edges and keep the smallest that works: O(2^n · n).',
    optimal: 'One post-order walk computing subtree parities; toggle each edge whose lower side is odd; impossible if the whole tree is odd. O(n) plus sorting.',
    edgeCases: ['start equals target → [] (no toggles).', 'An odd number of wrong nodes → [-1].', 'A path where the two ends are wrong → every edge on the path is toggled.', 'Two wrong nodes joined by one edge → that single edge.'],
    mistakes: ['Returning [] instead of [-1] when the wrong count is odd.', 'Sorting edge indices as text.', 'Toggling edges greedily from the top, which does not account for the parity below.'],
    hints: ['Is toggling the same edge twice ever useful?', 'Cut the edge above some node. Which toggles can change how many wrong nodes are below the cut, and by how much?'],
    interview: 'State that each edge is used 0 or 1 times, then prove the subtree-parity rule (it also shows the answer is unique, hence minimal). Mention the parity check for impossibility and an iterative DFS for 100,000 nodes.',
  },
  examples: [
    { name: 'Two far-apart wrong nodes', raw: { n: '6', edges: '0 1\n1 2\n1 3\n3 4\n0 5', start: '001010', target: '000000' }, why: 'Nodes 2 and 4 are wrong; the edges on the path between them (2–1, 1–3, 3–4) are toggled.' },
    { name: 'Ends of a path', raw: { n: '3', edges: '0 1\n1 2', start: '010', target: '111' }, why: 'Nodes 0 and 2 are wrong; both edges are toggled, so the middle node flips twice and stays as it was.' },
    { name: 'Already equal', raw: { n: '2', edges: '0 1', start: '10', target: '10' }, why: 'Nothing to change: the answer is the empty list.' },
    { name: 'Impossible', raw: { n: '4', edges: '0 1\n0 2\n0 3', start: '0000', target: '0111' }, why: 'Three nodes are wrong, an odd number, and each toggle changes two: [-1].' },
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
    const str = (): string => Array.from({ length: n }, (): string => (rand() < 0.5 ? '0' : '1')).join('');
    return { n: S(n), edges: lines.join('\n'), start: str(), target: str() };
  },
});
