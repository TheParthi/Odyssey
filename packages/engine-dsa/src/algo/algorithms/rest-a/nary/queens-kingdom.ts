import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Edge = [number, number];

interface In {
  readonly k: number;
  readonly edges: Edge[];
}

const MAX_EDGES = 5;
const INT = /^\d+$/;

const header = solveNote(
  'returns the largest total happiness reachable by choosing exactly k industry cities',
  'k and edges',
  'A plain function is enough; the tree is stored as adjacency lists inside the call.',
  'Choosing k sites in a hierarchy so that the most traffic passes through the rest.',
);

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** The kingdom as an undirected graph (city 0 is a placeholder and never drawn as reached). */
function picture(v: Vars, input: In): Viz {
  const n = input.edges.length + 1;
  const chosen = nums(v['chosen']);
  const order = nums(v['order']);
  const settled = chosen.length > 0 || Array.isArray(v['chosen']) ? chosen : order;
  const depth = nums(v['depth']);
  const gain = Array.isArray(v['size']) && depth.length === n + 1 ? nums(v['size']).map((s, c) => (depth[c] ?? 0) - (s - 1)) : [];
  const dist: Array<number | null> = Array.from({ length: n + 1 }, (_, c): number | null => (c === 0 ? null : gain.length === n + 1 ? (gain[c] ?? null) : depth.length === n + 1 ? (depth[c] ?? null) : null));
  let current: number | null = null;
  for (const name of ['up', 'w', 'c'] as const) {
    const val = v[name];
    if (current === null && typeof val === 'number' && val >= 1 && val <= n) current = val;
  }
  const parent = nums(v['parent']);
  const treeEdges = parent.flatMap((p, c): Array<readonly [number, number]> => (c >= 2 && p >= 1 ? [[p, c] as const] : []));
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.edges.map(([a, b]) => ({ u: a, v: b, w: 1 })),
    directed: false,
    current,
    settled,
    frontier: settled.map((c) => S(c)),
    frontierLabel: Array.isArray(v['chosen']) ? 'industry cities chosen so far' : 'cities in visiting order from the capital',
    dist,
    edge: null,
    treeEdges,
  };
}

export const queensKingdom = problem<In, number>({
  id: 'queens-kingdom',
  title: "Queen's Kingdom",
  source: restCredit(1229, "Queen's Kingdom", [tufPage('queens-kingdom', "Queen's Kingdom")]),
  family: 'tree',
  catalogueIds: ['t1229'],
  fields: [
    { name: 'k', label: 'Industry cities k', hint: 'A whole number from 1 to the number of roads.' },
    { name: 'edges', label: 'Roads', hint: `One road per line as "u v". The roads must form one tree on cities 1 to (roads + 1); city 1 is the capital. 1 to ${S(MAX_EDGES)} roads.`, multiline: true },
  ],
  limits: `1–${S(MAX_EDGES)} roads (2–${S(MAX_EDGES + 1)} cities) forming a tree, 1 ≤ k ≤ roads. (The original allows 200,000 roads; six cities keep the try-every-choice version short enough to step through.)`,
  parse(raw): Parsed<In> {
    const ls = lines(raw['edges']);
    if (ls.length === 0) return err('edges', 'Enter at least one road as "u v".');
    if (ls.length > MAX_EDGES) return err('edges', `${S(ls.length)} roads is over the limit of ${S(MAX_EDGES)}.`);
    const n = ls.length + 1;
    const edges: Edge[] = [];
    const root = Array.from({ length: n + 1 }, (_, c): number => c);
    const find = (c: number): number => {
      let x = c;
      while (root[x] !== x) x = root[x] ?? x;
      return x;
    };
    for (const [i, l] of ls.entries()) {
      const parts = l.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('edges', `Line ${S(i + 1)} ("${l}") should be "u v", two whole numbers.`);
      const [u, v] = parts.map(Number) as [number, number];
      if (u < 1 || u > n || v < 1 || v > n) return err('edges', `Line ${S(i + 1)}: with ${S(ls.length)} roads the cities are numbered 1 to ${S(n)}.`);
      if (u === v) return err('edges', `Line ${S(i + 1)}: a road must join two different cities.`);
      const ru = find(u);
      const rv = find(v);
      if (ru === rv) return err('edges', `Line ${S(i + 1)}: road ${S(u)}-${S(v)} closes a loop, so the roads are not a tree.`);
      root[ru] = rv;
      edges.push([u, v]);
    }
    const k = intValue(raw['k'], 'k', 1, edges.length);
    if (!k.ok) return k;
    return { ok: true, input: { k: k.input, edges } };
  },
  oracle({ k, edges }) {
    const n = edges.length + 1;
    const par: number[] = Array.from({ length: n + 1 }, (): number => -1);
    par[1] = 0;
    let grew = true;
    while (grew) {
      grew = false;
      for (const [a, b] of edges) {
        if (par[a] !== -1 && par[b] === -1) {
          par[b] = a;
          grew = true;
        } else if (par[b] !== -1 && par[a] === -1) {
          par[a] = b;
          grew = true;
        }
      }
    }
    let best = -Infinity;
    for (let mask = 0; mask < 1 << n; mask++) {
      let count = 0;
      for (let c = 1; c <= n; c++) if ((mask >> (c - 1)) & 1) count++;
      if (count !== k) continue;
      let total = 0;
      for (let t = 1; t <= n; t++) {
        if ((mask >> (t - 1)) & 1) continue;
        let below = 0;
        for (let c = 1; c <= n; c++) {
          if (c === t || !((mask >> (c - 1)) & 1)) continue;
          let up = par[c] ?? 0;
          while (up !== 0 && up !== t) up = par[up] ?? 0;
          if (up === t) below++;
        }
        total += below;
      }
      best = Math.max(best, total);
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every set of k cities',
    idea: 'Root the tree at the capital to know each city’s parent. Then build every set of exactly k industry cities by recursion, and for each set walk every envoy up to the capital, counting the tourism cities on the way. Keep the best total.',
    watch: ['n', 'adj', 'u', 'v', 'parent', 'order', 'i', 'w', 'best', 'chosen', 'from', 'total', 'c', 'up'],
    listing: `function solve({ k, edges }) {
  const n = edges.length + 1;
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n + 1).fill(0);
  const order = [1];
  for (let i = 0; i < order.length; i++) {
    for (const w of adj[order[i]]) {
      if (w !== parent[order[i]]) {
        parent[w] = order[i];
        order.push(w);
      }
    }
  }
  let best = 0;
  const chosen = [];
  function pick(from) {
    if (chosen.length === k) {
      let total = 0;
      for (const c of chosen) {
        let up = parent[c];
        while (up !== 0) {
          if (!chosen.includes(up)) total++;
          up = parent[up];
        }
      }
      best = Math.max(best, total);
      return;
    }
    for (let c = from; c <= n; c++) {
      chosen.push(c);
      pick(c + 1);
      chosen.pop();
    }
  }
  pick(1);
  return best;
}`,
    notes: [
      header,
      N(2, 'Works out the number of cities n.', 'A tree with r roads always has r + 1 cities.', 'edges.length + 1.', 'Scanning the roads for the largest label gives the same number with more work.', 'Sizing arrays for a tree given as an edge list.'),
      N(3, 'Makes an empty neighbour list for every city.', 'Walking the tree needs each city’s roads at hand.', 'n + 1 lists so cities can be indexed 1 to n directly (slot 0 unused).', 'An adjacency matrix would also work but wastes space on a sparse tree.', 'Turning an edge list into adjacency lists.'),
      N(4, 'Takes each road u-v.', 'Every road must be recorded at both of its ends.', 'Destructuring the pair into u and v.', 'An index loop over edges does the same with more noise.', 'Reading an undirected edge list.'),
      N(5, 'Records v as a neighbour of u.', 'Roads are two-way, so u can reach v.', 'push onto u’s list.', 'Storing only one direction would hide half the tree from the walk.', 'Building undirected adjacency.'),
      N(6, 'Records u as a neighbour of v.', 'The same road seen from the other end.', 'push onto v’s list.', 'Skipping it would break the walk whenever a road is written child-first.', 'Building undirected adjacency.'),
      N(8, 'Prepares a parent slot for every city, 0 meaning "none".', 'An envoy’s route to the capital is just the chain of parents.', 'City labels start at 1, so 0 is free to mark the capital’s missing parent.', 'Storing depths alone would not tell which cities lie on a route.', 'Rooting a tree with a parent array.'),
      N(9, 'Starts the visiting order at the capital, city 1.', 'Rooting from the capital makes every parent point toward it.', 'order doubles as a queue for a breadth-first walk.', 'A recursive depth-first walk would also root the tree.', 'Breadth-first traversal from a chosen root.'),
      N(10, 'Takes the next city of the visiting order, by position i.', 'Each city is expanded once, after its parent.', 'i walks along order while it keeps growing.', 'shift() on a queue would mutate it and hide the order.', 'Queue processing with an index instead of removal.'),
      N(11, 'Looks at each neighbour w of that city.', 'Neighbours other than the parent are its children.', 'for…of over the adjacency list.', 'Checking all n cities for a road would be slower.', 'Expanding a node in a tree walk.'),
      N(12, 'Checks that w is not the city’s own parent.', 'The parent is already placed; only children are new.', 'In a tree, the only visited neighbour is the parent.', 'A visited array works too but a tree does not need one.', 'Avoiding walking back up a tree.'),
      N(13, 'Records the city as w’s parent.', 'w’s route to the capital goes through this city.', 'A plain assignment into the parent array.', 'Storing the whole route per city would cost O(n²) memory.', 'Building parent links while walking.'),
      N(14, 'Adds w to the visiting order.', 'w’s own children are expanded later.', 'push at the end, so cities come out level by level.', 'Expanding w at once (depth-first) would also be correct.', 'Enqueuing a newly found node.'),
      N(18, 'Starts the best total at 0.', 'Every choice scores at least 0, so 0 never beats a real choice wrongly.', 'A plain number updated by every complete choice.', '-Infinity would also work; 0 is the true floor.', 'Running maximum over an exhaustive search.'),
      N(19, 'Holds the industry cities chosen so far.', 'The recursion adds and removes cities here as it explores.', 'A list used as a stack.', 'A bitmask over cities would also work and is the oracle’s way.', 'Building combinations with backtracking.'),
      N(20, 'Declares pick, which may choose cities numbered from and up.', 'Choosing in increasing order makes each set appear exactly once.', 'from is the smallest city still allowed.', 'Choosing in any order would visit each set k! times.', 'Generating k-combinations recursively.'),
      N(21, 'Checks whether k cities have been chosen.', 'A complete choice can now be scored.', 'Comparing the stack’s length with k.', 'Scoring partial choices would not answer the question.', 'The base case of a combination generator.'),
      N(22, 'Starts this choice’s total happiness at 0.', 'Each envoy adds its own count to it.', 'A plain number, fresh for every complete choice.', 'Reusing best for it would mix different choices.', 'Scoring one candidate.'),
      N(23, 'Takes each chosen industry city c.', 'Every industry city sends one envoy.', 'for…of over the chosen list.', 'Counting per receiving city is the other way round, used by the oracle.', 'Summing a score over members of a set.'),
      N(24, 'Moves to c’s parent, the first city on the envoy’s route.', 'The envoy’s own city never counts toward its happiness.', 'parent[c] (0 if c is the capital itself).', 'Starting at c would count the envoy’s home city.', 'Walking up a rooted tree.'),
      N(25, 'Keeps walking until the route has passed the capital.', 'Every city on the way to and including the capital is checked.', 'The capital’s parent is 0, which ends the walk.', 'Precomputing depths cannot tell which route cities are industry ones.', 'Following parent links to the root.'),
      N(26, 'Counts the city if it is a tourism city.', 'Happiness is the number of tourism cities passed, capital included.', 'A city is tourism when it is not in the chosen list.', 'Counting every city would ignore the choice entirely.', 'Testing membership while walking a path.'),
      N(27, 'Steps up to the next city on the route.', 'The walk continues toward the capital.', 'up becomes its own parent.', 'Jumping several levels would need extra tables.', 'Walking up a rooted tree.'),
      N(30, 'Keeps the larger of the best total and this choice’s total.', 'Only the best choice matters.', 'Math.max of the two.', 'An if comparison does the same.', 'Updating a running maximum.'),
      N(31, 'Returns from this complete choice.', 'Adding more cities would exceed k.', 'A bare return goes back to the caller’s loop.', 'Without it the loop below would add a (k + 1)-th city.', 'Ending a recursion branch.'),
      N(33, 'Tries each city c from from up to n as the next choice.', 'Every larger-numbered city may join the set.', 'c runs upward, so sets are built in increasing order.', 'Starting at 1 every time would repeat sets.', 'Branching in a combination generator.'),
      N(34, 'Adds c to the chosen cities.', 'This branch explores every set that contains c next.', 'push onto the chosen stack.', 'Copying the list per call would cost more memory.', 'Making a choice before recursing.'),
      N(35, 'Recurses, allowing only cities after c.', 'Cities up to c have already been decided for this branch.', 'Calling pick(c + 1) moves the lower bound past c.', 'pick(c) would allow c twice.', 'Recursing in a combination generator.'),
      N(36, 'Removes c again.', 'The next pass of the loop tries a different city in this slot.', 'pop undoes the push.', 'Forgetting it leaves stale cities in later choices.', 'Undoing a choice when backtracking.'),
      N(39, 'Starts the search with every city allowed.', 'City 1 is the smallest label.', 'pick(1) explores every set of k cities.', 'There is no other entry point.', 'Launching a backtracking search.'),
      N(40, 'Returns the best total found.', 'Every set of k cities has been scored.', 'best is the running maximum.', 'Returning the set itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(C(n, k) · k · n)', space: 'O(n)', reason: 'There are C(n, k) sets; each scores k envoys walking up to n cities and checking membership. The parent array, queue and recursion take O(n).' },
  },
  optimal: {
    name: 'Score each city, take the k best',
    idea: 'Making city c industry adds depth(c) for its own envoy but removes one happiness from every industry city below it. The best choice always picks a city together with all cities below it, so c is worth depth(c) - (subtree size - 1). Sort these values and add the k largest.',
    watch: ['n', 'adj', 'u', 'v', 'parent', 'depth', 'order', 'i', 'c', 'w', 'size', 'gain', 'total'],
    listing: `function solve({ k, edges }) {
  const n = edges.length + 1;
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n + 1).fill(0);
  const depth = new Array(n + 1).fill(0);
  const order = [1];
  for (let i = 0; i < order.length; i++) {
    const c = order[i];
    for (const w of adj[c]) {
      if (w !== parent[c]) {
        parent[w] = c;
        depth[w] = depth[c] + 1;
        order.push(w);
      }
    }
  }
  const size = new Array(n + 1).fill(1);
  for (let i = n - 1; i > 0; i--) {
    size[parent[order[i]]] += size[order[i]];
  }
  const gain = [];
  for (let c = 1; c <= n; c++) {
    gain.push(depth[c] - (size[c] - 1));
  }
  gain.sort((x, y) => y - x);
  let total = 0;
  for (let i = 0; i < k; i++) {
    total += gain[i];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Works out the number of cities n.', 'A tree with r roads always has r + 1 cities.', 'edges.length + 1.', 'Scanning for the largest label gives the same number with more work.', 'Sizing arrays for a tree given as an edge list.'),
      N(3, 'Makes an empty neighbour list for every city.', 'Walking the tree needs each city’s roads at hand.', 'n + 1 lists so cities are indexed 1 to n directly.', 'An adjacency matrix wastes space on a sparse tree.', 'Turning an edge list into adjacency lists.'),
      N(4, 'Takes each road u-v.', 'Every road is recorded at both of its ends.', 'Destructuring the pair into u and v.', 'An index loop does the same with more noise.', 'Reading an undirected edge list.'),
      N(5, 'Records v as a neighbour of u.', 'Roads are two-way, so u can reach v.', 'push onto u’s list.', 'One direction only would hide half the tree.', 'Building undirected adjacency.'),
      N(6, 'Records u as a neighbour of v.', 'The same road seen from the other end.', 'push onto v’s list.', 'Skipping it breaks roads written child-first.', 'Building undirected adjacency.'),
      N(8, 'Prepares a parent slot for every city, 0 meaning "none".', 'Subtree sizes are passed up along parent links.', 'City labels start at 1, so 0 marks the capital’s missing parent.', 'Recursion could return sizes instead, at the cost of deep call stacks.', 'Rooting a tree with a parent array.'),
      N(9, 'Prepares a depth for every city, the capital at 0.', 'A city’s envoy passes depth(c) cities on its way, capital included.', 'Filled in as the walk reaches each city.', 'Walking up for each city would cost O(n) per city.', 'Recording distances from the root.'),
      N(10, 'Starts the visiting order at the capital, city 1.', 'Rooting at the capital makes depths and parents point toward it.', 'order doubles as a breadth-first queue.', 'A depth-first walk would also work.', 'Breadth-first traversal from a chosen root.'),
      N(11, 'Takes the next city of the visiting order, by position i.', 'Each city is expanded once, after its parent.', 'i walks along order while it grows.', 'shift() would destroy the order needed later.', 'Queue processing with an index.'),
      N(12, 'Names that city c.', 'It is read several times in the inner loop.', 'order[i] saved in a constant.', 'Writing order[i] everywhere is noisier.', 'Naming the node being expanded.'),
      N(13, 'Looks at each neighbour w of c.', 'Neighbours other than the parent are c’s children.', 'for…of over the adjacency list.', 'Checking all n cities would be slower.', 'Expanding a node in a tree walk.'),
      N(14, 'Checks that w is not c’s parent.', 'Only children are new to the walk.', 'In a tree the only visited neighbour is the parent.', 'A visited array works too but is unnecessary here.', 'Avoiding walking back up a tree.'),
      N(15, 'Records c as w’s parent.', 'w’s size will be added to c’s later.', 'A plain assignment.', 'Storing children lists instead also works.', 'Building parent links while walking.'),
      N(16, 'Sets w’s depth one more than c’s.', 'w is one road further from the capital.', 'One more than the depth of c.', 'Counting the route length later would repeat work.', 'Breadth-first depth labelling.'),
      N(17, 'Adds w to the visiting order.', 'Its own children come later.', 'push at the end of order.', 'Expanding it at once (depth-first) is also correct.', 'Enqueuing a newly found node.'),
      N(21, 'Starts every subtree size at 1, the city itself.', 'Children add their sizes to their parents next.', 'An array of ones, indexed by city.', 'Counting descendants by walking down from each city costs O(n²).', 'Bottom-up subtree sizes.'),
      N(22, 'Walks the visiting order backwards, skipping the capital.', 'In reverse order every child is finished before its parent.', 'i runs from n - 1 down to 1; position 0 is the capital, which has no parent.', 'Recursion gives the same post-order with a call stack.', 'Post-order accumulation without recursion.'),
      N(23, 'Adds this city’s subtree size to its parent’s.', 'A parent’s subtree holds itself plus all its children’s subtrees.', 'size[parent] += size[city].', 'Adding 1 instead of the whole size would only count children.', 'Aggregating a value up a tree.'),
      N(25, 'Prepares the list of city values.', 'Each city gets one score; the best k are taken.', 'An empty array filled for cities 1 to n.', 'A heap of size k would avoid the full sort.', 'Collecting scores before selecting.'),
      N(26, 'Takes each city c.', 'Every city, the capital included, has a value.', 'c runs from 1 to n.', 'Skipping the capital is fine only if k < n, which the limits guarantee but the formula does not need.', 'Scoring every node.'),
      N(27, 'Stores c’s value: depth minus the number of cities below it.', 'Its envoy gains depth(c); each of the size(c) - 1 industry cities below loses one.', 'depth[c] - (size[c] - 1).', 'Greedily re-scoring after each pick gives the same picks more slowly.', 'Turning a set objective into independent per-item values.'),
      N(29, 'Sorts the values from largest to smallest.', 'The answer is the sum of the k largest.', 'sort with y - x, numeric and descending.', 'The default sort would order the numbers as text.', 'Selecting the top k by sorting.'),
      N(30, 'Starts the total at 0.', 'The k best values are added to it.', 'A plain number, increased k times.', 'reduce over a slice does the same in one line.', 'Summing a selection.'),
      N(31, 'Takes the i-th largest value, for the first k.', 'Exactly k industry cities are required.', 'i runs from 0 to k - 1.', 'Taking only positive values would break the "exactly k" rule.', 'Summing a prefix of a sorted list.'),
      N(32, 'Adds that value to the total.', 'Each chosen city contributes its value.', 'total += gain[i].', 'Nothing simpler adds a value.', 'Accumulating a sum.'),
      N(34, 'Returns the largest total happiness.', 'The k best values have been added.', 'total is the answer.', 'Returning the chosen cities is a different question.', 'The end of a greedy selection.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The walk and the size pass are O(n); sorting the n values dominates. Adjacency lists, parents, depths, sizes and values take O(n).' },
  },
  teaching: {
    statement: 'A kingdom has cities 1 to n joined by n - 1 two-way roads that form a tree; city 1 is the capital. Exactly k cities become industry cities and the rest are tourism cities (the capital may be either). Each industry city sends one envoy along the unique route to the capital; the envoy’s happiness is the number of tourism cities on that route, not counting its own city but counting the capital if it is a tourism city. Choose the k industry cities to make the total happiness as large as possible, and return that total.',
    inputFormat: 'k: a whole number, 1 ≤ k ≤ number of roads. edges: one road per line as "u v"; the roads form a tree on cities 1 to (roads + 1).',
    outputFormat: 'One number: the largest possible total happiness.',
    intuition: 'Deep cities are good industry cities because their envoys pass many cities. If a city is industry, every city below it should be industry too (swapping one would only help), so choosing c costs one happiness for each of the size(c) - 1 cities below it. That turns the choice into independent per-city values depth(c) - (size(c) - 1); take the k largest.',
    bruteForce: 'Generate every set of k cities and walk each envoy up to the capital counting tourism cities: about C(n, k) · k · n work.',
    optimal: 'One breadth-first walk for parents and depths, a reverse pass for subtree sizes, then sort the n values depth - (size - 1) and add the k largest: O(n log n) time, O(n) memory.',
    edgeCases: ['A single road (two cities), k = 1 → the city that is not the capital, worth 1.', 'k = number of roads → every city but one is industry; usually every non-capital city.', 'Roads may be written with either end first; the tree must still be rooted at city 1.', 'With 200,000 roads, trying sets is hopeless and recursion can overflow; the iterative walk avoids both.'],
    mistakes: ['Scoring each city by depth alone and forgetting that industry cities below it lose one happiness each.', 'Counting the envoy’s own city as a tourism city it passes.', 'Rooting the tree at whichever city appears first in the list instead of at city 1.', 'Using 32-bit integers for the total in the full-size problem (it can reach about 10^10).'],
    hints: ['If a city is industry, should the cities below it be tourism or industry?', 'How much does turning one more city into industry change the total, if everything below it is already industry?'],
    interview: 'Argue the exchange step carefully (an optimal set is closed downward), then derive depth - (size - 1). Mention the iterative walk to avoid stack overflow on a 200,000-city chain and the 64-bit total.',
  },
  examples: [
    { name: 'Two branches from the capital', raw: { k: '2', edges: '1 2\n2 3\n1 4' }, why: 'The deep city 3 (worth 2) and the leaf 4 (worth 1) beat choosing 2 together with 3, which would cost 3 its happiness from passing 2.' },
    { name: 'One road', raw: { k: '1', edges: '1 2' }, why: 'The smallest kingdom: the only good industry city is 2, whose envoy reaches the tourism capital.' },
    { name: 'A chain, three industry cities', raw: { k: '3', edges: '1 2\n2 3\n3 4\n4 5\n5 6' }, why: 'Choosing the three deepest cities: each envoy passes three tourism cities, total 9.' },
    { name: 'Roads written child-first', raw: { k: '3', edges: '2 1\n3 1\n4 2\n5 2\n6 3' }, why: 'The tree must still be rooted at city 1; the three leaves at depth 2 are worth 2 each, total 6.' },
    { name: 'Every road’s far end is industry', raw: { k: '4', edges: '1 2\n1 3\n1 4\n1 5' }, why: 'A star with k equal to the number of roads: all four leaves, each worth 1.' },
  ],
  generate(rand) {
    const r = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 1, MAX_EDGES);
    const n = r + 1;
    const label = Array.from({ length: n }, (_, i): number => i + 1);
    for (let i = n - 1; i > 1; i--) {
      const j = randInt(rand, 1, i);
      const t = label[i] ?? 0;
      label[i] = label[j] ?? 0;
      label[j] = t;
    }
    const out: string[] = [];
    for (let i = 1; i < n; i++) {
      const p = label[randInt(rand, 0, i - 1)] ?? 1;
      const c = label[i] ?? 1;
      out.push(rand() < 0.5 ? `${S(p)} ${S(c)}` : `${S(c)} ${S(p)}`);
    }
    return { k: S(randInt(rand, 1, r)), edges: out.join('\n') };
  },
});
