import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly wells: number[];
  readonly pipes: Array<[number, number, number]>;
}

const MAX_N = 6;
const MAX_PIPES = 5;
const MAX_COST = 20;

const header = solveNote(
  'returns the least total cost so that every house gets water, either from its own well or through pipes to a house that has water',
  'n (houses 1 to n), wells (wells[i - 1] is the price of a well at house i) and pipes (each [house, house, price], usable both ways)',
  'A plain function is enough; the only state is a few arrays and running totals.',
  'Planning a cheapest network where every point must be linked to some supply, not one fixed source.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Houses 1..n plus node 0, the "ground water" every well draws from; well prices are edges to node 0. */
function baseEdges(input: In): Array<{ u: number; v: number; w: number }> {
  return [...input.wells.map((w, i) => ({ u: 0, v: i + 1, w })), ...input.pipes.map(([a, b, w]) => ({ u: a, v: b, w }))];
}

function brutePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const mask = num(v['mask']) ?? 0;
  const cost = num(v['cost']);
  const best = num(v['best']);
  const chosen = input.pipes.flatMap(([a, b], j) => (((mask >> j) & 1) === 1 ? [[a, b] as const] : []));
  return {
    kind: 'graph',
    n: input.n + 1,
    edges: baseEdges(input),
    directed: false,
    current: num(v['h']),
    settled: [],
    frontier: [`pipe subset ${S(mask)}: cost so far ${cost === null ? '–' : S(cost)}`, `best ${best === null || !Number.isFinite(best) ? 'none yet' : S(best)}`],
    frontierLabel: 'node 0 = a well; drawn tree = pipes in this subset',
    dist: Array.from({ length: input.n + 1 }, () => null),
    edge: null,
    treeEdges: chosen,
  };
}

function dsuPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const parent = Array.isArray(v['parent']) ? (v['parent'] as number[]) : Array.from({ length: input.n + 1 }, (_, i) => i);
  const root = (x: number): number => {
    let y = x;
    for (let k = 0; k <= parent.length && parent[y] !== y; k++) y = parent[y] ?? y;
    return y;
  };
  const size = parent.map((_, k) => (parent[k] === k ? parent.filter((__, z) => root(z) === k).length : 0));
  const a = num(v['a']);
  const b = num(v['b']);
  const ra = num(v['ra']);
  const rb = num(v['rb']);
  return {
    kind: 'dsu',
    parent: [...parent],
    size,
    highlight: [ra, rb].filter((x): x is number => x !== null),
    edge: a !== null && b !== null ? [a, b] : null,
    components: parent.filter((p, k) => p === k).length,
    answers: [`total ${S(num(v['total']) ?? 0)}`, `links bought ${S(num(v['used']) ?? 0)} of ${S(input.n)}`, 'node 0 stands for "has a well"'],
  };
}

export const optimizeWaterDistributionInAVillage = problem<In, number>({
  id: 'optimize-water-distribution-in-a-village',
  title: 'Optimize Water Distribution in a Village',
  source: restCredit(584, 'Optimize Water Distribution in a Village', [
    tufPage('optimize-water-distribution-in-a-village', 'Optimize Water Distribution in a Village'),
    doocs(1168, 'Optimize Water Distribution in a Village'),
    leetcode('optimize-water-distribution-in-a-village', 1168, 'Optimize Water Distribution in a Village'),
  ]),
  family: 'graph',
  catalogueIds: ['t0584'],
  fields: [
    { name: 'n', label: 'Houses n', hint: `A whole number from 2 to ${S(MAX_N)}. Houses are numbered 1 to n.` },
    { name: 'wells', label: 'Well prices', hint: `Exactly n whole numbers from 0 to ${S(MAX_COST)}; the i-th is the price of a well at house i.` },
    { name: 'pipes', label: 'Pipes', hint: `One per line: "house house price", houses 1 to n, two different houses, price 0 to ${S(MAX_COST)}. 1 to ${S(MAX_PIPES)} pipes; pipes work both ways and the same pair may appear twice.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} houses, 1–${S(MAX_PIPES)} pipes, prices 0–${S(MAX_COST)}. (The original allows 10,000 houses, 10,000 pipes and prices up to 100,000; this size keeps the subset search short enough to watch.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const wells = intList(raw['wells'], 'wells', { min: n.input, max: n.input, lo: 0, hi: MAX_COST });
    if (!wells.ok) return wells;
    const lines = (raw['pipes'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('pipes', 'Enter at least one pipe, like "1 2 4".');
    if (lines.length > MAX_PIPES) return err('pipes', `${S(lines.length)} pipes is over the limit of ${S(MAX_PIPES)}.`);
    const pipes: Array<[number, number, number]> = [];
    for (const [i, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 3 || !parts.every((p) => /^\d+$/.test(p))) return err('pipes', `Line ${S(i + 1)} ("${line}") should be "house house price", three whole numbers.`);
      const [a, b, w] = parts.map(Number) as [number, number, number];
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('pipes', `Line ${S(i + 1)}: houses are numbered 1 to ${S(n.input)}.`);
      if (a === b) return err('pipes', `Line ${S(i + 1)} joins house ${S(a)} to itself; a pipe links two different houses.`);
      if (w > MAX_COST) return err('pipes', `Line ${S(i + 1)}: price over ${S(MAX_COST)}.`);
      pipes.push([a, b, w]);
    }
    return { ok: true, input: { n: n.input, wells: wells.input, pipes } };
  },
  oracle({ n, wells, pipes }) {
    const V = n + 1;
    const w = Array.from({ length: V }, () => new Array<number>(V).fill(Number.POSITIVE_INFINITY));
    for (let i = 1; i <= n; i++) {
      (w[0] as number[])[i] = wells[i - 1] as number;
      (w[i] as number[])[0] = wells[i - 1] as number;
    }
    for (const [a, b, c] of pipes) {
      const rowA = w[a] as number[];
      const rowB = w[b] as number[];
      rowA[b] = Math.min(rowA[b] as number, c);
      rowB[a] = Math.min(rowB[a] as number, c);
    }
    const inTree = new Array<boolean>(V).fill(false);
    const key = new Array<number>(V).fill(Number.POSITIVE_INFINITY);
    key[0] = 0;
    let sum = 0;
    for (let round = 0; round < V; round++) {
      let pick = -1;
      for (let x = 0; x < V; x++) if (!inTree[x] && (pick === -1 || (key[x] as number) < (key[pick] as number))) pick = x;
      inTree[pick] = true;
      sum += key[pick] as number;
      for (let x = 0; x < V; x++) if (!inTree[x]) key[x] = Math.min(key[x] as number, (w[pick] as number[])[x] as number);
    }
    return sum;
  },
  format: (o) => S(o),
  pic: dsuPic,
  brute: {
    name: 'Every set of pipes, cheapest well per group',
    idea: 'Try every subset of the pipes. The chosen pipes split the houses into connected groups, and each group needs exactly one well, best placed at its cheapest house. Price = chosen pipes + one cheapest well per group; keep the smallest price over all subsets.',
    watch: ['mask', 'j', 'old', 'comp', 'h', 'cheap', 'cost', 'best'],
    pic: brutePic,
    listing: `function solve({ n, wells, pipes }) {
  const m = pipes.length;
  let best = Infinity;
  let mask = 0;
  let cost = 0;
  let comp = [];
  let old = 0;
  let cheap = [];
  let j = 0;
  let h = 0;
  for (mask = 0; mask < (1 << m); mask++) {
    comp = Array.from({ length: n + 1 }, (_, x) => x);
    cost = 0;
    for (j = 0; j < m; j++) {
      if (((mask >> j) & 1) === 1) {
        cost += pipes[j][2];
        old = comp[pipes[j][0]];
        comp = comp.map((x) => (x === old ? comp[pipes[j][1]] : x));
      }
    }
    cheap = new Array(n + 1).fill(Infinity);
    for (h = 1; h <= n; h++) {
      cheap[comp[h]] = Math.min(cheap[comp[h]], wells[h - 1]);
    }
    cost += cheap.filter((x) => x < Infinity).reduce((s, x) => s + x, 0);
    if (cost < best) {
      best = cost;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores m, the number of pipes on offer.', 'The subsets of pipes are numbered 0 to 2^m - 1, so m sets the loop bound.', 'Reads the length of the pipes list once.', 'Reading pipes.length in every test would give the same number.', 'Enumerating subsets with a bitmask.'),
      N(3, 'Starts best at Infinity: no plan priced yet.', 'The first priced plan must replace it, whatever it costs.', 'Any real price is smaller than Infinity.', 'Starting at the sum of all wells also works, since that plan is always valid.', 'A running minimum over many candidates.'),
      N(4, 'Declares mask, the subset of pipes being tried.', 'Bit j of mask set means pipe j is built in this plan.', 'A plain number; the for loop below counts it up.', 'An array of booleans per subset would be clearer but much longer to build.', 'Bitmask enumeration of subsets.'),
      N(5, 'Declares cost, the price of the plan being tried.', 'Declaring it before the loops keeps it visible in every step.', 'Reset to 0 for each subset, then pipes and wells are added.', 'A const inside the loop would vanish between steps.', 'Scratch totals in a brute-force search.'),
      N(6, 'Declares comp, the group label of each house.', 'Houses joined by chosen pipes must end up with the same label.', 'comp[h] is a house number that names h\'s group.', 'A union-find would be faster; relabelling is simpler to follow.', 'Tracking connected groups in a small graph.'),
      N(7, 'Declares old, the label being replaced while joining two groups.', 'The relabel line needs the old label fixed before it rewrites the array.', 'Set from one end of the pipe just before the relabel.', 'Reading comp[a] inside the map callback would change mid-way in other designs.', 'Merging groups by relabelling.'),
      N(8, 'Declares cheap, the cheapest well found in each group.', 'Each group must buy exactly one well, and the cheapest one is the right pick.', 'cheap[label] holds the smallest well price among houses with that label.', 'Sorting each group\'s wells would work but does more than needed.', 'Taking a minimum per group.'),
      N(9, 'Declares j, the pipe index for the inner loop.', 'Declaring it here avoids a fresh name on every step of the loop.', 'A plain counter reused for every subset.', 'let j inside the for header works too; the engine just reads it more cheaply this way.', 'Loop counters shown in a trace.'),
      N(10, 'Declares h, the house index for the well loop.', 'Same reason as j: one name reused by every subset.', 'Counts houses from 1 to n.', 'Counting from 0 would need +1 everywhere a house number is used.', 'Loop counters shown in a trace.'),
      N(11, 'Walks every subset of pipes, from none to all of them.', 'The cheapest plan uses some subset of pipes, so trying them all is sure to find it.', 'mask runs from 0 to 2^m - 1; 1 << m is 2^m.', 'Recursion choosing "build / skip" per pipe gives the same subsets.', 'Exhaustive search over subsets.'),
      N(12, 'Gives every house its own group label.', 'Before any pipe of this subset is built, no two houses are joined.', 'Array.from makes [0, 1, …, n]; index 0 is unused.', 'Using n entries and h - 1 everywhere would save one slot but add noise.', 'Initialising a partition into singletons.'),
      N(13, 'Resets the price of this plan to 0.', 'Each subset is priced from scratch.', 'A plain assignment.', 'Keeping a running sum across subsets would mix plans.', 'Starting a fresh candidate.'),
      N(14, 'Looks at each pipe in turn.', 'Each pipe is either in this subset or not.', 'j runs over the pipe indices 0 to m - 1.', 'Iterating only the set bits is faster but harder to read.', 'Reading the members of a bitmask.'),
      N(15, 'Checks whether pipe j is built in this plan.', 'Only built pipes cost money and join houses.', 'Shifts mask right by j and keeps the lowest bit.', 'mask & (1 << j) works the same way.', 'Testing one bit of a bitmask.'),
      N(16, 'Adds the pipe\'s price to the plan.', 'Every built pipe is paid for, even one that joins houses already joined.', 'pipes[j][2] is the price.', 'Skipping useless pipes here is an optimisation, not needed for correctness.', 'Pricing a candidate.'),
      N(17, 'Remembers the group label of the pipe\'s first house.', 'All houses with this label are about to move into the other end\'s group.', 'Reads comp at the first house number.', 'Reading it inside the callback would be confusing to watch.', 'Merging two labelled groups.'),
      N(18, 'Moves every house of the first group into the second group.', 'The pipe joins the two groups into one; they now share a label.', 'map rewrites each label equal to old with the label of the second house.', 'A union-find with find and union does this in near-constant time.', 'Merging groups by relabelling, the simplest union.'),
      N(21, 'Starts every group\'s cheapest well at Infinity.', 'No well has been seen for any group yet.', 'One slot per possible label 0 to n.', 'A Map from label to price works the same.', 'Minimum per bucket.'),
      N(22, 'Looks at each house from 1 to n.', 'Every house\'s well is a candidate for its group\'s one well.', 'h counts the houses.', 'Iterating groups instead would need the members of each.', 'Scanning items into buckets.'),
      N(23, 'Keeps the cheaper of the group\'s best well and this house\'s well.', 'One well per group is enough, and it should be the cheapest one.', 'Math.min at the slot named by the house\'s group label.', 'A second well in the same group only adds cost.', 'Bucketed minimum.'),
      N(25, 'Adds one cheapest well per group to the plan\'s price.', 'Each group gets water only if one of its houses has a well.', 'Keeps the labels that were used (finite) and sums them.', 'Counting each group once avoids paying for two wells.', 'Summing per-group results.'),
      N(26, 'Checks whether this plan beats the best so far.', 'Only a cheaper plan should replace the answer.', 'A plain comparison with best.', 'Math.min would hide when the answer changed.', 'Running minimum.'),
      N(27, 'Records this plan\'s price as the new best.', 'It is the cheapest plan seen so far.', 'A plain assignment.', 'Storing the mask too would let you show which pipes to build.', 'Updating a running minimum.'),
      N(30, 'Returns the cheapest plan\'s price.', 'Every subset of pipes has been priced.', 'best always holds a number: the plan with no pipes is valid.', 'Returning the mask would answer which pipes, not how much.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^m · m · n)', space: 'O(n)', reason: 'There are 2^m subsets of pipes; each joins up to m pipes by relabelling n houses and scans n wells. Only the label and well arrays are kept.' },
  },
  optimal: {
    name: 'Kruskal with a well node',
    idea: 'Add a pretend node 0, "the ground water". A well at house i becomes a pipe from 0 to i priced at the well. Now every house must be linked to node 0, so the answer is a minimum spanning tree of n + 1 nodes: sort all links by price and take each one that joins two separate groups.',
    watch: ['edges', 'parent', 'x', 'a', 'b', 'c', 'ra', 'rb', 'total', 'used'],
    listing: `function solve({ n, wells, pipes }) {
  const edges = wells.map((w, i) => [0, i + 1, w]).concat(pipes);
  edges.sort((x, y) => x[2] - y[2]);
  const parent = Array.from({ length: n + 1 }, (_, i) => i);
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  let total = 0;
  let used = 0;
  let ra = 0;
  let rb = 0;
  for (const [a, b, c] of edges) {
    ra = find(a);
    rb = find(b);
    if (ra === rb) {
      continue;
    }
    parent[ra] = rb;
    total += c;
    used += 1;
    if (used === n) {
      break;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Turns each well into a link from node 0 to its house, then adds the real pipes.', 'With node 0 standing for "has a well", every way of watering the village is a tree linking all n + 1 nodes.', 'map builds [0, house, price] for each well; concat appends the pipes.', 'Handling wells as a special case inside Kruskal is possible but much messier.', 'Turning "each item may use its own supply" into a single virtual source.'),
      N(3, 'Sorts all links from cheapest to dearest.', 'Kruskal takes cheap links first; a link it takes is always safe to keep.', 'sort by the price, which is the third number.', 'A min-heap gives the same order lazily; sorting once is simpler.', 'The first step of Kruskal\'s algorithm.'),
      N(4, 'Starts a union-find where every node is its own group.', 'It tells quickly whether two nodes are already linked.', 'parent[i] = i means i is the root of its own group.', 'Relabelling arrays like the brute force costs O(n) per join.', 'Disjoint-set union for connectivity.'),
      N(5, 'Defines find, which returns the root of x\'s group.', 'Two nodes are linked exactly when their roots are equal.', 'Climbs parent links until a node points to itself.', 'A recursive find with full path compression is just as good.', 'The find half of union-find.'),
      N(6, 'Keeps climbing while x is not a root.', 'Only a root points to itself.', 'Compares parent[x] with x.', 'A fixed number of climbs would not work for deep chains.', 'Walking up a union-find tree.'),
      N(7, 'Points x at its grandparent (path halving).', 'This shortens the chain so later finds are faster.', 'Skips one level: parent of parent.', 'Full compression after the climb flattens more but needs a second loop.', 'Keeping union-find trees shallow.'),
      N(8, 'Moves x one step up.', 'The climb continues from the (new) parent.', 'Reads the parent just updated.', 'Using a separate variable would leave x unchanged for the caller, which does not need it.', 'Walking up a union-find tree.'),
      N(10, 'Returns the root that was reached.', 'It names the group x belongs to.', 'x points to itself here.', 'Returning the chain length would answer a different question.', 'The result of find.'),
      N(12, 'Starts the total price at 0.', 'Each link taken is added to it.', 'A plain number that only grows.', 'Summing at the end would need a list of chosen links.', 'Accumulating an MST\'s weight.'),
      N(13, 'Counts the links taken so far.', 'A tree on n + 1 nodes has exactly n links, so the work can stop at n.', 'Increased once per accepted link.', 'Without it the loop would still finish, just a little later.', 'Early exit in Kruskal.'),
      N(14, 'Declares ra, the root of the link\'s first end.', 'Declaring it before the loop keeps it visible in every step.', 'Set by find each pass.', 'A const in the loop would hide it between passes.', 'Loop variables shown in a trace.'),
      N(15, 'Declares rb, the root of the link\'s second end.', 'Same reason as ra.', 'Set by find each pass.', 'Same reason as ra.', 'Loop variables shown in a trace.'),
      N(16, 'Takes the links in price order.', 'The cheapest link that joins two groups is always part of some cheapest plan.', 'for...of gives a, b (the two ends) and c (the price).', 'Prim\'s algorithm grows one tree instead; both give the same total.', 'The main loop of Kruskal.'),
      N(17, 'Finds the group of the first end.', 'Needed to tell whether the link joins two groups.', 'Calls find on a.', 'Storing group labels directly would cost O(n) per join.', 'Union-find query.'),
      N(18, 'Finds the group of the second end.', 'Same reason, for the other end.', 'Calls find on b.', 'Same reason as above.', 'Union-find query.'),
      N(19, 'Checks whether both ends already share water.', 'A link inside one group would only add cost.', 'Equal roots mean the same group.', 'Taking it anyway would make a cycle and overpay.', 'Cycle check in Kruskal.'),
      N(20, 'Skips the useless link.', 'Its two ends are already connected.', 'continue moves on to the next link.', 'Nothing else needs doing for it.', 'Rejecting a cycle edge.'),
      N(22, 'Joins the two groups.', 'After this link, both ends share water (or both lack it together).', 'Hangs one root under the other.', 'Union by size keeps trees shallower; path halving is enough here.', 'The union half of union-find.'),
      N(23, 'Pays for this link.', 'It is part of the plan.', 'Adds the price c to total.', 'Nothing simpler.', 'Accumulating an MST\'s weight.'),
      N(24, 'Counts this link.', 'The tree is complete after n links.', 'Adds 1 to the used counter.', 'Counting groups instead gives the same stop.', 'Early exit in Kruskal.'),
      N(25, 'Checks whether all n houses are now linked to node 0.', 'Any further link would only close a cycle.', 'Compares used with n.', 'Running to the end of the list is correct but slower.', 'Stopping Kruskal early.'),
      N(26, 'Stops taking links.', 'The spanning tree is complete.', 'break leaves the for loop.', 'Letting the loop finish would only reject the rest.', 'Early exit once a spanning tree is complete.'),
      N(29, 'Returns the price of the cheapest plan.', 'The tree touches every house and node 0, so every house has water.', 'total holds the summed prices.', 'Returning the chosen links would answer which to build.', 'The answer of an MST problem.'),
    ],
    complexity: { time: 'O((n + m) log (n + m))', space: 'O(n + m)', reason: 'Sorting the n well links and m pipes dominates; each find is nearly constant with path halving. The link list and the parent array take O(n + m).' },
  },
  teaching: {
    statement: 'A village has n houses numbered 1 to n. A house gets water either by building its own well, at the price given for that house, or by being joined through pipes to a house that has water. Each pipe joins two houses, works both ways and has its own price; the same pair of houses may be offered more than once. Find the least total price that gives every house water.',
    inputFormat: 'n: the number of houses. wells: n prices, the i-th for a well at house i. pipes: lines "house house price".',
    outputFormat: 'One whole number: the smallest total price for wells and pipes that gives every house water.',
    intuition: 'Wells are the awkward part: there is no single source. Pretend all wells draw from one hidden reservoir, node 0, and a well is just a pipe from node 0. Now "every house has water" means "every house is connected to node 0", and the cheapest way to connect everything is a minimum spanning tree.',
    bruteForce: 'Try every subset of pipes. The built pipes split houses into groups; each group buys one well at its cheapest house. Keep the cheapest total. This is O(2^m · m · n).',
    optimal: 'Kruskal on n + 1 nodes: the n well links from node 0 plus the m pipes, sorted by price, joined with union-find. O((n + m) log (n + m)).',
    edgeCases: ['Only one pipe offered (the smallest input).', 'Wells cheaper than every pipe: each house builds its own well.', 'A free pipe (price 0) is always worth building.', 'Two pipes between the same houses: only the cheaper can help.', 'A pipe joining houses that are already connected is skipped.'],
    mistakes: ['Building an MST over the houses only and then adding one well: some groups may be better off with their own wells.', 'Forgetting that wells can cost 0, or that pipes can cost 0.', 'Treating houses as 0-based when the pipes use 1 to n.', 'Stopping Kruskal after n - 1 links instead of n (there are n + 1 nodes).'],
    hints: ['Wells have no partner house. Can you invent one?', 'If every well connects to the same pretend node, what does "everyone has water" become?', 'Which algorithm finds the cheapest set of links that connects every node?'],
    interview: 'Lead with the virtual node trick: it turns a mixed "wells or pipes" choice into a plain minimum spanning tree on n + 1 nodes. Then name Kruskal with union-find (or Prim with a heap) and the O((n + m) log (n + m)) bound. Mention that the tree has exactly n edges, so you can stop early.',
  },
  examples: [
    { name: 'Mix of a well and pipes', raw: { n: '4', wells: '6 2 7 5', pipes: '1 2 1\n2 3 3\n3 4 2\n1 4 9' }, why: 'One well at house 2 (price 2) plus pipes 1-2, 3-4 and 2-3 waters everything for 8.' },
    { name: 'Wells beat the only pipe', raw: { n: '2', wells: '3 4', pipes: '1 2 10' }, why: 'The smallest input: one pipe, too expensive, so both houses build wells for 7.' },
    { name: 'A pipe that closes a loop', raw: { n: '3', wells: '9 9 2', pipes: '1 2 1\n2 3 1\n1 3 1' }, why: 'After 1-2 and 2-3, the pipe 1-3 joins houses already linked and is skipped; the well at house 3 finishes it: 4.' },
    { name: 'Cheap wells everywhere', raw: { n: '3', wells: '1 2 1', pipes: '1 2 5\n2 3 4\n3 1 0' }, why: 'The free pipe 3-1 lets houses 1 and 3 share a well; house 2 builds its own: 1 + 2 + 0 = 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const wells = Array.from({ length: n }, () => (rand() < 0.1 ? 0 : randInt(rand, 1, MAX_COST)));
    const m = randInt(rand, 1, MAX_PIPES);
    const lines: string[] = [];
    for (let k = 0; k < m; k++) {
      const a = randInt(rand, 1, n);
      let b = randInt(rand, 1, n - 1);
      if (b >= a) b += 1;
      lines.push(`${S(a)} ${S(b)} ${S(rand() < 0.1 ? 0 : randInt(rand, 1, MAX_COST))}`);
    }
    return { n: S(n), wells: wells.join(' '), pipes: lines.join('\n') };
  },
});
