import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

type Road = [number, number, number];

interface In {
  readonly n: number;
  readonly roads: Road[];
}

const header = solveNote(
  'returns the cheapest total repair cost that connects every city to every other, or -1 if the roads cannot connect them',
  'n and roads',
  'A plain function is enough; the tree is grown or assembled within one call.',
  'Cheapest wiring, piping or road networks that must reach every site: the minimum spanning tree.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  let dist: Array<number | null> = Array.from({ length: n + 1 }, () => null);
  let settled: number[] = [];
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  if (Array.isArray(v['dist'])) dist = (v['dist'] as unknown[]).map((x) => (typeof x === 'number' && x >= 0 ? x : null));
  if (Array.isArray(v['inTree'])) settled = (v['inTree'] as unknown[]).flatMap((t, c) => (t === true ? [c] : []));
  if (typeof v['pick'] === 'number' && v['pick'] >= 1) current = v['pick'];
  if (typeof v['a'] === 'number' && typeof v['b'] === 'number') edge = [v['a'], v['b']];
  dist[0] = null;
  const frontier = Array.isArray(v['parent']) ? (v['parent'] as number[]).flatMap((p, c) => (c === 0 ? [] : [`${S(c)}→${S(p)}`])) : [];
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.roads.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: false,
    current,
    settled,
    frontier,
    frontierLabel: 'parent links (city → parent; city 0 does not exist)',
    dist,
    edge,
    treeEdges: [],
  };
}

export const roadReparation = problem<In, number>({
  id: 'road-reparation',
  title: 'Road Reparation',
  source: restCredit(1146, 'Road Reparation', [
    page('TakeUForward practice page: "Road Reparation"', 'https://takeuforward.org/practice/dsa/road-reparation'),
    page('CSES 1675 (a similar task)', 'https://cses.fi/problemset/task/1675', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1146'],
  fields: [
    { name: 'n', label: 'Cities n', hint: 'A whole number from 1 to 7. Cities are numbered 1 to n.' },
    { name: 'roads', label: 'Roads', hint: 'One road per line as "a b cost": two different cities from 1 to n and a repair cost from 1 to 1000000000. 0 to 10 roads, at most one per pair; roads go both ways.', multiline: true },
  ],
  limits: '1–7 cities, 0–10 roads with costs 1 to 10⁹, at most one road per pair of cities. (The original allows 10⁵ cities and 2 × 10⁵ roads; a small map keeps every choice visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 7);
    if (!n.ok) return n;
    const ls = lines(raw['roads']);
    if (ls.length > 10) return err('roads', `${S(ls.length)} roads is over the limit of 10.`);
    const roads: Road[] = [];
    const seen = new Set<string>();
    for (const [k, l] of ls.entries()) {
      const parts = l.split(/[\s,]+/);
      if (parts.length !== 3 || !parts.every((p) => INT.test(p))) return err('roads', `Line ${S(k + 1)} ("${l}") should be "a b cost", three whole numbers.`);
      const [a, b, w] = parts.map(Number) as [number, number, number];
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('roads', `Line ${S(k + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (a === b) return err('roads', `Line ${S(k + 1)}: a road must join two different cities.`);
      if (w < 1 || w > 1000000000) return err('roads', `Line ${S(k + 1)}: cost ${S(w)} is outside 1 to 1000000000.`);
      const key = `${S(Math.min(a, b))}-${S(Math.max(a, b))}`;
      if (seen.has(key)) return err('roads', `Line ${S(k + 1)}: there is already a road between ${S(a)} and ${S(b)}.`);
      seen.add(key);
      roads.push([a, b, w]);
    }
    return { ok: true, input: { n: n.input, roads } };
  },
  oracle({ n, roads }) {
    let best = -1;
    for (let s = 0; s < 1 << roads.length; s++) {
      const adj: number[][] = Array.from({ length: n + 1 }, () => []);
      let cost = 0;
      roads.forEach(([a, b, w], k) => {
        if ((s >> k) & 1) {
          adj[a]?.push(b);
          adj[b]?.push(a);
          cost += w;
        }
      });
      const seen = new Set<number>([1]);
      const stack = [1];
      while (stack.length > 0) {
        const c = stack.pop() ?? 1;
        for (const d of adj[c] ?? []) {
          if (!seen.has(d)) {
            seen.add(d);
            stack.push(d);
          }
        }
      }
      if (seen.size === n && (best === -1 || cost < best)) best = cost;
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Grow one tree, scanning every city each round (Prim, no heap)',
    idea: 'Start the network at city 1. Each round, scan every city outside the network and add the one reachable by the cheapest known road, then update the cheapest known roads from the newcomer. If some round finds nothing reachable, the cities cannot all be connected.',
    watch: ['inTree', 'dist', 'total', 'round', 'pick', 'c', 'a', 'b', 'w'],
    listing: `function solve({ n, roads }) {
  const inTree = new Array(n + 1).fill(false);
  const dist = new Array(n + 1).fill(-1);
  dist[1] = 0;
  let total = 0;
  for (let round = 0; round < n; round++) {
    let pick = -1;
    for (let c = 1; c <= n; c++) {
      if (!inTree[c] && dist[c] >= 0 && (pick === -1 || dist[c] < dist[pick])) {
        pick = c;
      }
    }
    if (pick === -1) {
      return -1;
    }
    inTree[pick] = true;
    total += dist[pick];
    for (const [a, b, w] of roads) {
      if (a === pick && !inTree[b] && (dist[b] < 0 || w < dist[b])) {
        dist[b] = w;
      } else if (b === pick && !inTree[a] && (dist[a] < 0 || w < dist[a])) {
        dist[a] = w;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates inTree, one flag per city, all false.', 'A city joins the network once and must not be added twice.', 'Index 0 is unused so city numbers can be used directly.', 'A Set of joined cities works too.', 'Tracking visited nodes in a graph algorithm.'),
      N(3, 'Creates dist: the cheapest known road from the network to each city, -1 for none.', 'Each round picks the outside city with the cheapest connecting road.', 'Costs are at least 1, so -1 safely means "no road known".', 'Infinity is the usual choice but prints poorly.', 'The key array of Prim\'s algorithm.'),
      N(4, 'Sets city 1\'s cost to 0.', 'The network starts at city 1, which costs nothing to include.', 'dist[1] = 0 makes city 1 the first pick.', 'Any city could be the start; the final cost does not depend on it.', 'Seeding a growth algorithm with a start node.'),
      N(5, 'Starts the total repair cost at 0.', 'Each joining road adds its cost.', 'total is the answer being built.', 'Summing dist at the end gives the same number.', 'Accumulating the tree\'s weight.'),
      N(6, 'Runs n rounds, one city joining per round.', 'A spanning network on n cities takes exactly n joins (the first is free).', 'round counts from 0 to n - 1.', 'A while loop until all cities join does the same.', 'The outer loop of Prim\'s algorithm.'),
      N(7, 'Sets pick to -1: no city chosen yet this round.', 'The scan may find no reachable outside city.', '-1 is not a city number.', 'A boolean flag beside pick works but adds a variable.', 'A "best so far" index with a none value.'),
      N(8, 'Scans every city c.', 'Without a heap, the cheapest outside city is found by looking at all of them.', 'c runs from 1 to n.', 'A priority queue finds it in O(log n), at the cost of more code.', 'Linear-scan selection in Prim\'s algorithm.'),
      N(9, 'Checks c is outside, reachable, and cheaper than the current pick.', 'The network must grow by its cheapest connecting road.', 'Three tests: not in the tree, a known road (dist ≥ 0), and a lower cost.', 'Leaving out dist[c] ≥ 0 would pick unreachable cities.', 'Choosing the minimum among candidates.'),
      N(10, 'Remembers c as the best city so far.', 'Its connecting road is the cheapest seen this round.', 'Stores the city number.', 'Storing the cost too saves a lookup, but dist[pick] already has it.', 'Updating a running minimum by index.'),
      N(13, 'Checks whether no outside city is reachable.', 'With cities left but no road to them, the network can never be complete.', 'pick stays -1 only if every outside city has dist -1.', 'Counting joined cities at the end also detects it.', 'Detecting a disconnected graph.'),
      N(14, 'Returns -1: the cities cannot all be connected.', 'Some city has no road leading to the network.', 'Ends the function at once.', 'Finishing the rounds would only find the same thing.', 'Failing fast once an answer is certain.'),
      N(16, 'Adds pick to the network.', 'Its cheapest road is now repaired.', 'Sets its flag to true.', 'Nothing simpler records the join.', 'Settling a node in a greedy graph algorithm.'),
      N(17, 'Adds the cost of the road that brought pick in.', 'That road is part of the cheapest network.', 'dist[pick] is that road\'s cost (0 for the start).', 'Nothing else needs adding.', 'Summing the chosen edges.'),
      N(18, 'Looks at every road.', 'Roads touching the newcomer may give cheaper links to outside cities.', 'Destructures each road into a, b and cost w.', 'An adjacency list visits only pick\'s roads, which is faster.', 'Relaxing a newly settled node\'s edges.'),
      N(19, 'Checks a road from pick to an outside city b that beats b\'s known cost.', 'A cheaper link to b makes b easier to add later.', 'pick must be the a end; b must be outside; the cost must improve.', 'Storing each road twice (both directions) removes the else-if branch.', 'Lowering a key in Prim\'s algorithm.'),
      N(20, 'Records w as b\'s cheapest known road.', 'b can now join the network for cost w.', 'Assigns into dist[b].', 'Nothing simpler records the improvement.', 'Lowering a key in Prim\'s algorithm.'),
      N(21, 'Checks the same road the other way: from pick to an outside city a.', 'Roads go both ways, so pick may be the b end.', 'Only tested when the first branch did not apply.', 'Listing each road in both directions avoids this second test.', 'Handling undirected edges stored once.'),
      N(22, 'Records w as a\'s cheapest known road.', 'a can now join the network for cost w.', 'Assigns into dist[a].', 'Nothing simpler records the improvement.', 'Lowering a key in Prim\'s algorithm.'),
      N(26, 'Returns the total repair cost.', 'All n cities joined, each through its cheapest possible road.', 'total holds the sum of the chosen roads.', 'Returning the list of roads would answer a different question.', 'The end of Prim\'s algorithm.'),
    ],
    complexity: { time: 'O(n² + n · m)', space: 'O(n)', reason: 'Each of the n rounds scans all n cities and all m roads; two arrays of n entries are stored.' },
  },
  optimal: {
    name: 'Cheapest roads first, skipping cycles (Kruskal with union-find)',
    idea: 'Sort the roads by cost. Take them from cheapest up, and repair a road only if it joins two groups of cities that are not yet connected; a union-find structure answers "already connected?" almost instantly. If fewer than n - 1 roads were repaired, the cities cannot all be connected.',
    watch: ['parent', 'total', 'joined', 'a', 'b', 'w', 'ra', 'rb', 'c'],
    listing: `function solve({ n, roads }) {
  const order = roads.slice().sort((p, q) => p[2] - q[2]);
  const parent = Array.from({ length: n + 1 }, (_, c) => c);
  function find(c) {
    while (parent[c] !== c) {
      parent[c] = parent[parent[c]];
      c = parent[c];
    }
    return c;
  }
  let total = 0;
  let joined = 0;
  for (const [a, b, w] of order) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      total += w;
      joined++;
    }
  }
  if (joined !== n - 1) {
    return -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Copies the roads and sorts them by cost, cheapest first.', 'Kruskal considers roads in cost order so the first road joining two groups is the cheapest one.', 'slice copies; the comparator subtracts the third entries.', 'A min-heap of roads gives the same order lazily.', 'Kruskal\'s algorithm for minimum spanning trees.'),
      N(3, 'Creates parent: every city starts as its own group leader.', 'Union-find tracks which cities are already connected.', 'parent[c] = c for every city; index 0 is unused.', 'A group-label array with relabelling works but costs O(n) per merge.', 'Initialising a disjoint-set union.'),
      N(4, 'Declares find, which returns the leader of c\'s group.', 'Two cities are connected exactly when they have the same leader.', 'Follows parent links up to a city that is its own parent.', 'Recursive find with full path compression is the other common form.', 'The find operation of union-find.'),
      N(5, 'Keeps climbing while c is not a leader.', 'Only a leader is its own parent.', 'Compares parent[c] with c.', 'Nothing simpler detects the top.', 'Walking up a union-find tree.'),
      N(6, 'Points c at its grandparent (path halving).', 'This shortens the path for every later find, keeping the trees flat.', 'parent[c] skips one level up.', 'Full path compression points every node at the root, with a second pass.', 'Path halving in union-find.'),
      N(7, 'Moves c up to its (new) parent.', 'The climb continues from there.', 'c becomes parent[c].', 'Nothing simpler moves up the tree.', 'Walking up a union-find tree.'),
      N(9, 'Returns the leader of the group.', 'c is now its own parent.', 'The leader stands for the whole group.', 'Returning the depth too would be needed for union by rank.', 'The result of a union-find find.'),
      N(11, 'Starts the total repair cost at 0.', 'Each repaired road adds its cost.', 'total is the answer being built.', 'Summing a list of chosen roads works too.', 'Accumulating the tree\'s weight.'),
      N(12, 'Starts joined, the count of repaired roads, at 0.', 'A connected network of n cities needs exactly n - 1 roads.', 'Counted as roads are taken.', 'Counting groups left instead (starting at n) says the same.', 'Detecting whether a spanning tree was completed.'),
      N(13, 'Takes the roads from cheapest to dearest.', 'Each cheaper road gets the first chance to join two groups.', 'Destructures each road into a, b and cost w.', 'Index access works but reads worse.', 'The main loop of Kruskal\'s algorithm.'),
      N(14, 'Finds the leader of a\'s group.', 'Needed to tell whether a and b are already connected.', 'Calls find(a), which also flattens the path.', 'Nothing simpler gives the group.', 'Querying a disjoint-set union.'),
      N(15, 'Finds the leader of b\'s group.', 'Compared with ra on the next line.', 'Calls find(b), which also flattens the path.', 'Nothing simpler gives the group.', 'Querying a disjoint-set union.'),
      N(16, 'Checks whether a and b are in different groups.', 'A road inside one group would only make a cycle and waste money.', 'Different leaders mean not yet connected.', 'Searching the graph each time would cost O(n + m) per road.', 'Cycle detection in Kruskal\'s algorithm.'),
      N(17, 'Merges the two groups by hanging ra under rb.', 'From now on a and b report the same leader.', 'One assignment links the two trees.', 'Union by size hangs the smaller tree under the larger to keep depth low.', 'The union operation of union-find.'),
      N(18, 'Adds this road\'s cost to the total.', 'It is the cheapest road joining these two groups, so it belongs to a cheapest network.', 'total grows by w.', 'Nothing else needs adding.', 'Summing the chosen edges.'),
      N(19, 'Counts one more repaired road.', 'After n - 1 of them, all cities are connected.', 'joined grows by one.', 'Stopping the loop at n - 1 roads is a small speed-up.', 'Counting tree edges.'),
      N(22, 'Checks whether fewer than n - 1 roads were repaired.', 'Then at least two groups were never joined: the cities cannot all be connected.', 'A spanning tree has exactly n - 1 edges.', 'Checking that every find returns the same leader also works.', 'Detecting a disconnected graph after Kruskal.'),
      N(23, 'Returns -1: no repair plan connects every city.', 'Some cities have no road chain to the others.', 'Ends the function with the impossible answer.', 'Nothing could fix a missing road.', 'Reporting an impossible spanning tree.'),
      N(25, 'Returns the total repair cost.', 'Exactly n - 1 roads were repaired, the cheapest possible set.', 'total is the weight of the minimum spanning tree.', 'Returning the roads would answer a different question.', 'The end of Kruskal\'s algorithm.'),
    ],
    complexity: { time: 'O(m log m)', space: 'O(n + m)', reason: 'Sorting the m roads dominates; each find is nearly constant thanks to path halving. The sorted copy and parent array take linear memory.' },
  },
  teaching: {
    statement: 'A region has n cities, numbered 1 to n, and some broken two-way roads, each with a repair cost. Choose roads to repair so that every city can reach every other city through repaired roads, paying as little as possible in total. Return that total, or -1 if even repairing every road would leave some city cut off.',
    inputFormat: 'n: the number of cities. roads: lines "a b cost", one per road, two different cities and a positive cost; at most one road per pair.',
    outputFormat: 'One whole number: the minimum total cost, or -1.',
    intuition: 'The cheapest connecting network never contains a cycle (dropping a road from a cycle keeps everything connected and saves money), so it is a tree: a minimum spanning tree. Both classic greedy rules build it: grow one tree by its cheapest outgoing road (Prim), or take the cheapest roads overall while skipping any that close a cycle (Kruskal).',
    bruteForce: 'Prim\'s algorithm with plain scans: each of n rounds looks at every city and every road, O(n² + n · m) time.',
    optimal: 'Kruskal\'s algorithm: sort the roads, join groups with union-find, O(m log m) time and O(n + m) memory. (Prim with a heap is equally good.)',
    edgeCases: ['One city: nothing to repair, the answer is 0.', 'A city with no roads at all: -1.', 'Two separate clusters of cities: -1, even if each cluster is connected inside.', 'Costs up to 10⁹ with up to 10⁵ cities: the total needs a 64-bit integer.'],
    mistakes: ['Returning the sum even when fewer than n - 1 roads were joined (a disconnected map).', 'Using a 32-bit total in Java or C++.', 'Forgetting that roads go both ways when building adjacency or relaxing edges.'],
    hints: ['Can the cheapest network ever contain a cycle?', 'If you take roads from cheapest up, which roads should you refuse?'],
    interview: 'Name it as a minimum spanning tree. Give Kruskal with union-find (path compression plus union by size), state O(m log m), and handle disconnection by counting joined edges. Mention Prim with a heap as the alternative and 64-bit sums.',
  },
  examples: [
    { name: 'Five cities, several cheap detours', raw: { n: '5', roads: '1 2 4\n2 3 2\n3 1 5\n3 4 7\n4 5 1\n2 5 6\n1 4 3' }, why: 'The cheapest network uses the roads costing 1, 2, 3 and 4, total 10; the 5, 6 and 7 roads would close cycles.' },
    { name: 'Two separate clusters', raw: { n: '4', roads: '1 2 3\n3 4 1' }, why: 'Cities 1–2 and 3–4 have no road between them, so the answer is -1.' },
    { name: 'One city', raw: { n: '1', roads: '' }, why: 'The smallest input: one city is already connected, so nothing is paid.' },
    { name: 'The direct road is the dearest', raw: { n: '3', roads: '1 2 10\n2 3 1\n1 3 2' }, why: 'Going 1–3–2 costs 3, far less than repairing the direct 1–2 road.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 7);
    const pairs: Array<[number, number]> = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) pairs.push([a, b]);
    for (let k = pairs.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pairs[k] as [number, number];
      pairs[k] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, Math.min(pairs.length, n - 1), Math.min(10, pairs.length));
    const hi = rand() < 0.85 ? 20 : 1000000000;
    const out = pairs.slice(0, m).map(([a, b]) => (rand() < 0.5 ? `${S(a)} ${S(b)}` : `${S(b)} ${S(a)}`) + ` ${S(randInt(rand, 1, hi))}`);
    return { n: S(n), roads: out.join('\n') };
  },
});
