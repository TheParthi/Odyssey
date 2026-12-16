import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly connections: Array<[number, number, number]>;
}

const MAX_N = 6;
const MAX_EDGES = 7;
const MAX_COST = 20;

const header = solveNote(
  'returns the least total cost of roads that link all n cities together, or -1 if the roads offered cannot link them all',
  'n (cities 0 to n - 1) and connections (each [a, b, cost], a two-way road)',
  'A plain function; the small union-find lives inside it.',
  'Laying cable, pipes or roads so every site is joined at the lowest price: the minimum spanning tree.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const labels = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : Array.isArray(v['label']) ? (v['label'] as unknown[]) : [];
  const mask = num(v['mask']);
  const chosen = Array.isArray(v['chosen'])
    ? (v['chosen'] as unknown[]).flatMap((p) => (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' ? [[p[0], p[1]] as const] : []))
    : mask === null
      ? []
      : input.connections.flatMap(([a, b], e) => (((mask >> e) & 1) === 1 ? [[a, b] as const] : []));
  const a = num(v['a']);
  const b = num(v['b']);
  const e = num(v['e']);
  const look = a !== null && b !== null ? ([a, b] as const) : e !== null && e < input.connections.length ? ([input.connections[e]?.[0] ?? 0, input.connections[e]?.[1] ?? 0] as const) : null;
  const facts = [`total = ${S(v['total'] ?? 0)}`];
  if (typeof v['pieces'] === 'number') facts.push(`pieces = ${S(v['pieces'])}`);
  if (typeof v['used'] === 'number') facts.push(`roads used = ${S(v['used'])}`);
  if (typeof v['best'] === 'number') facts.push(`best = ${S(v['best'])}`);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.connections.map(([x, y, w]) => ({ u: x, v: y, w })),
    directed: false,
    current: num(v['x']),
    settled: [],
    frontier: facts,
    frontierLabel: Array.isArray(v['parent']) ? 'numbers on cities: parent in the union-find' : 'numbers on cities: group label',
    dist: Array.from({ length: input.n }, (_, k) => num(labels[k])),
    edge: look,
    treeEdges: chosen,
  };
}

export const connectingCitiesWithMinimumCost = problem<In, number>({
  id: 'connecting-cities-with-minimum-cost',
  title: 'Connecting Cities With Minimum Cost',
  source: restCredit(656, 'Connecting Cities With Minimum Cost', [
    tufPage('connecting-cities-with-minimum-cost', 'Connecting Cities With Minimum Cost'),
    doocs(1135, 'Connecting Cities With Minimum Cost'),
    page('Code360: "Connecting Cities With Minimum Cost" (similar problem)', 'https://www.naukri.com/code360/problems/connecting-cities-with-minimum-cost_1386586', 'related'),
    leetcode('connecting-cities-with-minimum-cost', 1135, 'Connecting Cities With Minimum Cost'),
  ]),
  family: 'graph',
  catalogueIds: ['t0656'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 1 to ${S(MAX_N)}. Cities are numbered 0 to n - 1.` },
    { name: 'connections', label: 'Roads offered', hint: `One per line: "city city cost", cost 1 to ${S(MAX_COST)}. Two-way, no repeats. 0 to ${S(MAX_EDGES)} roads.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} cities, 0–${S(MAX_EDGES)} roads with costs 1–${S(MAX_COST)}. (The original numbers cities 1 to n, allows 10,000 cities and roads and costs up to 100,000; seven roads keep the try-every-subset brute force at 128 subsets.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const edges = edgeList(raw['connections'], 'connections', n.input, { weighted: true, maxEdges: MAX_EDGES, maxW: MAX_COST });
    if (!edges.ok) return edges;
    const seen = new Set<string>();
    for (const [i, e] of edges.input.entries()) {
      if (e.w < 1) return err('connections', `Line ${S(i + 1)}: a road costs at least 1.`);
      if (e.u === e.v) return err('connections', `Line ${S(i + 1)} joins city ${S(e.u)} to itself; a road links two different cities.`);
      const key = `${S(Math.min(e.u, e.v))}-${S(Math.max(e.u, e.v))}`;
      if (seen.has(key)) return err('connections', `Line ${S(i + 1)} repeats the road between ${S(e.u)} and ${S(e.v)}; each pair may appear once.`);
      seen.add(key);
    }
    return { ok: true, input: { n: n.input, connections: edges.input.map((e) => [e.u, e.v, e.w] as [number, number, number]) } };
  },
  oracle({ n, connections }) {
    const cost = Array.from({ length: n }, () => new Array<number>(n).fill(Number.POSITIVE_INFINITY));
    for (const [a, b, w] of connections) {
      (cost[a] as number[])[b] = Math.min((cost[a] as number[])[b] as number, w);
      (cost[b] as number[])[a] = Math.min((cost[b] as number[])[a] as number, w);
    }
    const inTree = new Array<boolean>(n).fill(false);
    const link = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
    link[0] = 0;
    let sum = 0;
    for (let round = 0; round < n; round++) {
      let pick = -1;
      for (let k = 0; k < n; k++) if (!inTree[k] && (pick < 0 || (link[k] as number) < (link[pick] as number))) pick = k;
      if (!Number.isFinite(link[pick] as number)) return -1;
      inTree[pick] = true;
      sum += link[pick] as number;
      for (let k = 0; k < n; k++) if (!inTree[k]) link[k] = Math.min(link[k] as number, (cost[pick] as number[])[k] as number);
    }
    return sum;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every set of n - 1 roads',
    idea: 'A cheapest network that links n cities never has a loop, so it uses exactly n - 1 roads. Try every subset of the roads with that many members (a bit mask per subset), check that the chosen roads link everything by merging group labels, and keep the cheapest one that does.',
    watch: ['mask', 'e', 'label', 'old', 'pieces', 'total', 'best'],
    listing: `function solve({ n, connections }) {
  const m = connections.length;
  let best = -1;
  let mask = 0;
  let e = 0;
  let total = 0;
  let pieces = 0;
  let label = [];
  let old = 0;
  for (mask = 0; mask < 2 ** m; mask++) {
    if (mask.toString(2).split('1').length - 1 !== n - 1) {
      continue;
    }
    label = Array.from({ length: n }, (_, i) => i);
    total = 0;
    pieces = n;
    for (e = 0; e < m; e++) {
      if (((mask >> e) & 1) === 1) {
        total += connections[e][2];
        if (label[connections[e][0]] !== label[connections[e][1]]) {
          old = label[connections[e][1]];
          label = label.map((x) => (x === old ? label[connections[e][0]] : x));
          pieces--;
        }
      }
    }
    if (pieces === 1 && (best === -1 || total < best)) {
      best = total;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Counts the roads offered, m.', 'There are 2^m subsets of roads to try.', 'connections.length.', 'Reading the length inside the loop test works too.', 'Sizing an exhaustive search over subsets.'),
      N(3, 'Starts best at -1, meaning "no linking set found yet".', 'If no subset links all cities, -1 is the answer.', 'The first linking subset replaces it because of the best === -1 test.', 'Infinity would also work but would need turning into -1 at the end.', 'A running minimum with a "nothing yet" marker.'),
      N(4, 'Prepares mask, the subset being tried, as a bit pattern.', 'Declared once so every step can show it.', 'Bit e set means "road e is in the subset".', 'Recursion that picks or skips each road builds the same subsets.', 'Enumerating subsets with bit masks.'),
      N(5, 'Prepares e, the road being looked at.', 'Declared once so every step can show it.', 'Driven by the inner for loop.', 'A let in the for header would hide it between passes.', 'Loop counters over a list of roads.'),
      N(6, 'Prepares total, the cost of the subset.', 'Declared once so every step can show it.', 'Reset for each subset.', 'Same reason as e.', 'Scratch values of a search.'),
      N(7, 'Prepares pieces, how many separate groups the cities form.', 'All cities are linked exactly when one group is left.', 'Reset to n for each subset.', 'Running a BFS after choosing the roads would also test linking.', 'Counting connected components.'),
      N(8, 'Prepares label, a group number per city.', 'Two cities with the same label are linked by the chosen roads.', 'Reset to 0, 1, 2, ... for each subset.', 'A union-find is faster; relabelling is the plainest version.', 'Tracking groups while merging.'),
      N(9, 'Prepares old, the label being replaced in a merge.', 'Declared once so every step can show it.', 'Set just before each merge.', 'A const inside the if would hide it.', 'Scratch values of a merge.'),
      N(10, 'Walks every subset of the roads, from mask 0 up to 2^m - 1.', 'Every subset is a candidate network.', 'Each mask number is one subset.', 'Gosper\'s hack visits only masks with exactly n - 1 bits, skipping the count test.', 'Exhaustive search over subsets.'),
      N(11, 'Checks whether the subset has a size other than n - 1.', 'A network linking n cities with no wasted road has exactly n - 1 roads.', 'Counts the 1 bits by splitting the binary text at "1".', 'Allowing bigger subsets gives the same answer with more work, since costs are positive.', 'Filtering subsets by size.'),
      N(12, 'Skips the subset.', 'It cannot be a tree on all n cities.', 'continue goes to the next mask.', 'Nesting the rest inside an if works too.', 'Early skip inside a loop.'),
      N(14, 'Gives every city its own label.', 'Before any road is laid, every city is its own group.', 'Array.from builds 0, 1, ..., n - 1.', 'A union-find parent array starts the same way.', 'Initialising groups.'),
      N(15, 'Resets the cost of this subset to 0.', 'The chosen roads\' costs are added next.', 'A plain assignment.', 'Summing in a separate pass would also work.', 'Resetting an accumulator.'),
      N(16, 'Resets the group count to n.', 'Each merge of two groups lowers it by one.', 'A plain assignment.', 'Counting distinct labels at the end would also work.', 'Counting connected components.'),
      N(17, 'Looks at every road in turn.', 'Only roads in the subset are used.', 'e runs from 0 to m - 1.', 'Looping over set bits only would skip the test below.', 'Reading the members of a bit-mask subset.'),
      N(18, 'Checks whether road e is in the subset.', 'Bit e of the mask says so.', 'Shift the mask right by e and test the last bit.', 'mask & (1 << e) works the same way.', 'Testing a bit of a mask.'),
      N(19, 'Adds road e\'s cost to the subset\'s total.', 'Every chosen road is paid for.', 'Reads the third value of the connection.', 'Adding only roads that merge groups would undercount a subset with a loop.', 'Accumulating a cost.'),
      N(20, 'Checks whether the road joins two different groups.', 'A road inside one group adds nothing to the linking.', 'Compares the labels of its two cities.', 'A union-find find() answers the same question faster.', 'Detecting a cycle while building a forest.'),
      N(21, 'Remembers the label of the second city\'s group.', 'That whole group is about to take the first city\'s label.', 'A plain read before the relabel.', 'Reading it inside the map would see it change.', 'Merging groups by relabelling.'),
      N(22, 'Gives every city in the old group the first city\'s label.', 'The two groups are now one.', 'map returns a new array; only cities labelled old change.', 'A union-find just links one root to the other in O(1).', 'Merging groups by relabelling.'),
      N(23, 'Counts one group fewer.', 'Two groups became one.', 'pieces drops by one.', 'Counting labels at the end would do the same.', 'Counting connected components.'),
      N(27, 'Checks whether this subset links everything and beats the best so far.', 'Only a full network that is cheaper should replace the answer.', 'pieces === 1 means linked; best === -1 accepts the first one.', 'Math.min would not handle the -1 marker.', 'Keeping a running minimum.'),
      N(28, 'Records this subset\'s cost as the new best.', 'It is the cheapest full network so far.', 'A plain assignment.', 'Keeping the mask too would let you list the roads.', 'Updating a running minimum.'),
      N(31, 'Returns the cheapest network cost, or -1 if none links all cities.', 'Every subset of the right size has been tried.', 'best stays -1 when the roads cannot link everything.', 'Returning the roads would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^m · m · n)', space: 'O(n)', reason: 'There are 2^m masks; a mask of the right size reads all m roads and each merge relabels up to n cities. Only the label array is stored.' },
  },
  optimal: {
    name: 'Kruskal with union-find',
    idea: 'Sort the roads from cheapest to dearest and take each one that joins two cities not yet linked, skipping any that would close a loop. A union-find answers "already linked?" almost instantly. Stop at n - 1 roads; if the roads run out first, the cities cannot all be linked.',
    watch: ['order', 'parent', 'x', 'a', 'b', 'cost', 'ra', 'rb', 'chosen', 'total', 'used'],
    listing: `function solve({ n, connections }) {
  const order = connections.slice().sort((p, q) => p[2] - q[2]);
  const parent = Array.from({ length: n }, (_, i) => i);
  const chosen = [];
  let total = 0;
  let used = 0;
  let ra = 0;
  let rb = 0;
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  for (const [a, b, cost] of order) {
    ra = find(a);
    rb = find(b);
    if (ra === rb) {
      continue;
    }
    parent[ra] = rb;
    chosen.push([a, b]);
    total += cost;
    used++;
    if (used === n - 1) {
      break;
    }
  }
  return used === n - 1 ? total : -1;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the roads from cheapest to dearest.', 'Kruskal\'s rule: the cheapest road that does not close a loop is always safe to take.', 'slice copies; sort compares the third value, the cost.', 'Prim\'s algorithm grows one tree from a city instead and needs no sort.', 'Minimum spanning trees on edge lists.'),
      N(3, 'Makes every city its own group in the union-find.', 'Before any road, nothing is linked.', 'parent[i] = i marks city i as the root of its own group.', 'Relabelling whole groups (the brute force) costs O(n) per merge.', 'Initialising a disjoint-set union.'),
      N(4, 'Starts the list of roads taken.', 'It records the network being built, for the picture.', 'An empty array of [a, b] pairs.', 'Only the cost is asked for, so this list is optional.', 'Recording the edges of a spanning tree.'),
      N(5, 'Starts the total cost at 0.', 'Each road taken adds its cost.', 'A plain number, grown by each road taken.', 'Summing chosen afterwards would also work.', 'Accumulating a cost.'),
      N(6, 'Starts the count of roads taken at 0.', 'A spanning tree on n cities has exactly n - 1 roads.', 'A plain counter.', 'Counting groups left (n minus merges) says the same.', 'Knowing when a spanning tree is complete.'),
      N(7, 'Prepares ra, the root of the first city\'s group.', 'Declared once so every step can show it.', 'Set by find for each road.', 'A const inside the loop would hide it.', 'Loop variables of Kruskal.'),
      N(8, 'Prepares rb, the root of the second city\'s group.', 'Declared once so every step can show it.', 'Set by find for each road.', 'Same reason as ra.', 'Loop variables of Kruskal.'),
      N(9, 'Defines find, which returns the root of x\'s group.', 'Two cities are linked exactly when their roots match.', 'Follows parent links up to a city that is its own parent.', 'A recursive find with full path compression flattens more but uses the call stack.', 'Disjoint-set union (union-find).'),
      N(10, 'Climbs while x is not a root.', 'Only a root is its own parent.', 'Tests parent[x] against x.', 'Storing the root directly in every city would make merges O(n).', 'The find loop of union-find.'),
      N(11, 'Points x at its grandparent (path halving).', 'This shortens the path so later finds are faster.', 'parent[x] skips one level up.', 'Full path compression sets every node on the path to the root.', 'Keeping union-find trees shallow.'),
      N(12, 'Moves x one level up.', 'The climb continues from the new parent.', 'x = parent[x], after the halving above.', 'Without the halving this alone still finds the root, just slower on long chains.', 'The find loop of union-find.'),
      N(14, 'Returns the root of the group.', 'The caller compares roots to decide whether a road closes a loop.', 'x is now a root.', 'Nothing else is needed.', 'The result of find.'),
      N(16, 'Takes the roads in order of cost.', 'Cheaper roads get the first chance to join groups.', 'Destructuring names the two cities and the cost.', 'Order is what makes the greedy choice correct.', 'The main loop of Kruskal.'),
      N(17, 'Finds the group root of city a.', 'Needed to know whether a and b are already linked.', 'Calls find, which climbs parent links.', 'Comparing labels instead needs an O(n) relabel per merge.', 'Union-find queries.'),
      N(18, 'Finds the group root of city b.', 'Same reason as for city a, the other end.', 'Calls find, which climbs parent links.', 'Caching roots would go stale after merges.', 'Union-find queries.'),
      N(19, 'Checks whether a and b are already in one group.', 'Taking the road would then close a loop and only add cost.', 'Equal roots mean the same group.', 'Taking every road and removing loops later is far more work.', 'Cycle detection in Kruskal.'),
      N(20, 'Skips the road that would close a loop.', 'It would only add cost without linking anything new.', 'continue moves to the next road.', 'Nesting the rest in an else works too.', 'Skipping an edge that would close a cycle.'),
      N(22, 'Joins the two groups by hanging ra under rb.', 'From now on every city of both groups has the same root.', 'One assignment; union by size would keep trees shallower.', 'Attaching the smaller group under the larger one is the usual improvement.', 'The union step of union-find.'),
      N(23, 'Records the road in the network.', 'It is part of the cheapest network.', 'push the pair of cities.', 'Only needed for the picture or for listing the roads.', 'Recording spanning-tree edges.'),
      N(24, 'Adds the road\'s cost to the total.', 'The network pays for every road taken.', 'A plain addition.', 'Summing chosen later would also work.', 'Accumulating a cost.'),
      N(25, 'Counts one more road taken.', 'n - 1 roads finish the network.', 'used grows by one.', 'Tracking groups left would say the same.', 'Knowing when a spanning tree is complete.'),
      N(26, 'Checks whether the network is complete.', 'With n - 1 roads all cities are linked; dearer roads cannot help.', 'Compares used with n - 1.', 'Looping to the end is correct too, only slower.', 'Early exit in Kruskal.'),
      N(27, 'Stops taking roads.', 'Every city is already linked.', 'break leaves the for loop.', 'A return here would skip the shared check below.', 'Leaving a loop early.'),
      N(30, 'Returns the total, or -1 if fewer than n - 1 roads could be taken.', 'Too few useful roads means some city stayed apart.', 'A conditional expression on used.', 'Counting distinct roots at the end tells the same story.', 'Reporting a spanning tree or its absence.'),
    ],
    complexity: { time: 'O(m log m)', space: 'O(n + m)', reason: 'Sorting the m roads dominates; each find is nearly constant time with path halving. The union-find takes O(n) and the sorted copy O(m).' },
  },
  teaching: {
    statement: 'There are n cities and a list of two-way roads that could be built, each with a cost. Choose roads so that every city can reach every other, and make the total cost as small as possible. Return that cost, or -1 if the roads offered cannot link all the cities. (The original numbers cities from 1 to n; here they are 0 to n - 1.)',
    inputFormat: 'n: the number of cities. connections: lines "a b cost" for two different cities and a positive cost, no road listed twice.',
    outputFormat: 'One whole number: the least total cost that links every city, or -1 if that is impossible (0 when there is only one city).',
    intuition: 'The cheapest linking network has no loops (dropping a road from a loop keeps everything linked and saves money), so it is a spanning tree with n - 1 roads. Kruskal builds it greedily: the cheapest road that joins two separate groups is always part of some cheapest tree.',
    bruteForce: 'Try every subset of n - 1 roads, test whether it links all cities, keep the cheapest. 2^m subsets: only usable for a handful of roads.',
    optimal: 'Kruskal: sort roads by cost, add each that joins two different union-find groups, stop at n - 1 roads. O(m log m). Prim with a heap is the other standard answer.',
    edgeCases: ['One city: nothing to build, the answer is 0.', 'The roads leave some city cut off: -1.', 'Only one road and two cities: its cost.', 'A cheap road that would close a loop must be skipped.'],
    mistakes: ['Forgetting to check that n - 1 roads were taken, and returning a partial total.', 'Joining cities instead of their roots in the union-find.', 'Using Dijkstra\'s shortest-path tree, which is not the cheapest network.', 'Off-by-one with 1-based city numbers in the original.'],
    hints: ['Would the cheapest network ever contain a loop?', 'How many roads does a loop-free network on n cities have?', 'Which road is always safe to take first?'],
    interview: 'Name it as a minimum spanning tree and pick Kruskal (edge list given, sort + union-find) or Prim (adjacency + heap). Mention path compression and union by rank, the n - 1 early stop, and the -1 check for a disconnected graph. The same tree appears on the Odyssey Sheet as "Find the MST weight", where the graph is always connected.',
  },
  examples: [
    { name: 'Dear roads left out', raw: { n: '4', connections: '0 1 4\n1 2 3\n2 3 5\n0 3 2\n0 2 6' }, why: 'The three cheapest roads (2, 3, 4) already link all four cities, so the network is complete before 5 and 6 are looked at. Answer 9.' },
    { name: 'A road that closes a loop', raw: { n: '4', connections: '0 1 1\n1 2 2\n0 2 3\n2 3 8' }, why: 'Road 0-2 would close the loop 0-1-2 and is skipped; the dear road 2-3 is still needed. Answer 11.' },
    { name: 'Cannot link everything', raw: { n: '4', connections: '0 1 3\n2 3 4' }, why: 'Two separate pairs and no road between them: the answer is -1.' },
    { name: 'One city', raw: { n: '1', connections: '' }, why: 'The smallest case: nothing needs linking, so the cost is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push(rand() < 0.5 ? [a, b] : [b, a]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as [number, number];
      pairs[i] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, 0, Math.min(MAX_EDGES, pairs.length));
    return { n: S(n), connections: pairs.slice(0, m).map(([a, b]) => `${S(a)} ${S(b)} ${S(randInt(rand, 1, MAX_COST))}`).join('\n') };
  },
});
