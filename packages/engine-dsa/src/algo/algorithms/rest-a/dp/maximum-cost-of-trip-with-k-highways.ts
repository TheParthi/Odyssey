import { edgeList } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly highways: Array<[number, number, number]>;
  readonly k: number;
}

const header = solveNote(
  'returns the largest total toll of a trip that crosses exactly k highways and never visits a city twice, or -1 if no such trip exists',
  'n (cities 0 to n - 1), highways (each [city, city, toll], usable in both directions) and k',
  'A plain function holds the graph and the search; nothing here needs a class.',
  'Planning a route with an exact number of legs that may not revisit a stop, such as a delivery round or a tour.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The road map with the trip so far: cities on the path are settled, the highway being tried is highlighted. */
function mapPic(input: In, seen: unknown, city: unknown, u: unknown, best: unknown): Viz {
  const onPath = Array.isArray(seen) ? seen.flatMap((x, i) => (x === true ? [i] : [])) : [];
  const c = num(city);
  const to = num(u);
  return {
    kind: 'graph',
    n: input.n,
    edges: input.highways.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: false,
    current: c,
    settled: onPath,
    frontier: [`best so far: ${S(num(best) ?? -1)}`],
    frontierLabel: 'answer',
    dist: Array.from({ length: input.n }, () => null),
    edge: c !== null && to !== null ? [c, to] : null,
    treeEdges: [],
  };
}

/** The dp table: one row per set of visited cities that has a trip, one column per end city. */
function dpPic(input: In, dp: unknown, mask: unknown, v: unknown, nxt: unknown, u: unknown): Viz {
  const table = Array.isArray(dp) ? (dp as number[][]) : [];
  const m = num(mask);
  const rows = table.flatMap((row, r) => (Array.isArray(row) && (row.some((x) => x >= 0) || r === m || r === num(nxt)) ? [r] : []));
  const cityCols = Array.from({ length: input.n }, (_, c) => c);
  const cur = m !== null && num(v) !== null ? [rows.indexOf(m), num(v) ?? 0] as const : null;
  const tgt = num(nxt);
  const tu = num(u);
  return gridViz(
    rows.map((r) => cityCols.map((c) => {
      const x = table[r]?.[c] ?? -1;
      return x < 0 ? '' : S(x);
    })),
    {
      rowLabels: rows.map((r) => r.toString(2).padStart(input.n, '0')),
      colLabels: cityCols.map((c) => `end ${S(c)}`),
      tones: rows.map((r) => cityCols.map((c) => (r === tgt && c === tu ? ('on' as const) : r === m && c === num(v) ? ('done' as const) : ('plain' as const)))),
      current: cur !== null && cur[0] >= 0 ? [cur[0], cur[1]] : null,
      deps: tgt !== null && tu !== null && rows.includes(tgt) ? [[rows.indexOf(tgt), tu]] : [],
      depsLabel: 'the state this highway extends the trip into (rows: visited cities as bits, city 0 on the right)',
    },
  );
}

export const maximumCostOfTripWithKHighways = problem<In, number>({
  id: 'maximum-cost-of-trip-with-k-highways',
  title: 'Maximum Cost of Trip With K Highways',
  source: restCredit(1026, 'Maximum Cost of Trip With K Highways', [
    tufPage('maximum-cost-of-trip-with-k-highways', 'Maximum Cost of Trip With K Highways'),
    doocs(2247, 'Maximum Cost of Trip With K Highways'),
    leetcode('maximum-cost-of-trip-with-k-highways', 2247, 'Maximum Cost of Trip With K Highways'),
  ]),
  family: 'dp',
  catalogueIds: ['t1026'],
  fields: [
    { name: 'n', label: 'Cities n', hint: 'A whole number from 2 to 5. Cities are numbered 0 to n - 1.' },
    { name: 'highways', label: 'Highways', hint: 'One per line: "city city toll", tolls 0 to 100. 1 to 6 highways, no repeats, no highway from a city to itself.' },
    { name: 'k', label: 'Highways to cross, k', hint: 'A whole number from 1 to 6.' },
  ],
  limits: '2–5 cities, 1–6 highways with tolls 0–100, k from 1 to 6. (The original allows 15 cities, 50 highways and k up to 50; five cities keep the 32-row dp table and the search readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, 5);
    if (!n.ok) return n;
    const e = edgeList(raw['highways'], 'highways', n.input, { weighted: true, maxEdges: 6, maxW: 100 });
    if (!e.ok) return e;
    if (e.input.length === 0) return err('highways', 'Enter at least one highway as "city city toll".');
    const keys = new Set<string>();
    for (const { u, v } of e.input) {
      if (u === v) return err('highways', `The highway ${S(u)} ${S(v)} goes from a city to itself, which is not allowed.`);
      const key = `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
      if (keys.has(key)) return err('highways', `Cities ${S(u)} and ${S(v)} are joined twice; each pair may have one highway.`);
      keys.add(key);
    }
    const k = intValue(raw['k'], 'k', 1, 6);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, highways: e.input.map(({ u, v, w }) => [u, v, w] as [number, number, number]), k: k.input } };
  },
  oracle({ n, highways, k }) {
    const toll = new Map<string, number>();
    for (const [a, b, w] of highways) {
      toll.set(`${S(a)},${S(b)}`, w);
      toll.set(`${S(b)},${S(a)}`, w);
    }
    let best = -1;
    let routes: number[][] = Array.from({ length: n }, (_, c) => [c]);
    for (let step = 0; step < k; step++) {
      routes = routes.flatMap((r) => Array.from({ length: n }, (_, c) => c).filter((c) => !r.includes(c) && toll.has(`${S(r[r.length - 1] ?? -1)},${S(c)}`)).map((c) => [...r, c]));
    }
    for (const r of routes) {
      let sum = 0;
      for (let i = 1; i < r.length; i++) sum += toll.get(`${S(r[i - 1] ?? -1)},${S(r[i] ?? -1)}`) ?? 0;
      best = Math.max(best, sum);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    return dpPic(input, v['dp'], v['mask'], v['v'], v['nxt'], v['u']);
  },
  brute: {
    name: 'Try every trip by depth-first search',
    idea: 'Start a search from every city. From the current city, try each highway to a city not yet on the trip, mark it, go one level deeper with one highway fewer left, then unmark it on the way back. When no highways are left, the trip is complete: keep its total if it is the best. Exponential in the number of cities.',
    watch: ['adj', 'seen', 's', 'city', 'left', 'cost', 'u', 'toll', 'best'],
    pic(v, input) {
      return mapPic(input, v['seen'], v['city'], v['u'], v['best']);
    },
    listing: `function solve({ n, highways, k }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b, toll] of highways) {
    adj[a].push([b, toll]);
    adj[b].push([a, toll]);
  }
  const seen = new Array(n).fill(false);
  let best = -1;
  function dfs(city, left, cost) {
    if (left === 0) {
      best = Math.max(best, cost);
      return;
    }
    for (const [u, toll] of adj[city]) {
      if (!seen[u]) {
        seen[u] = true;
        dfs(u, left - 1, cost + toll);
        seen[u] = false;
      }
    }
  }
  for (let s = 0; s < n; s++) {
    seen[s] = true;
    dfs(s, k, 0);
    seen[s] = false;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates adj, an empty list of highways for every city.', 'The search asks "which highways leave this city?" over and over; a list per city answers that directly.', 'Array.from with a function makes n separate empty arrays.', 'new Array(n).fill([]) would share one array between all cities, a classic bug.', 'Building an adjacency list for a graph.'),
      N(3, 'Visits each highway [a, b, toll].', 'Every highway must be filed under both of its cities.', 'Array destructuring names the two cities and the toll.', 'An adjacency matrix of tolls would also work for so few cities.', 'Loading an edge list into an adjacency list.'),
      N(4, 'Files the highway under city a, leading to b.', 'From a, the trip may cross to b for this toll.', 'push adds the pair [b, toll].', 'Storing the highway\'s index instead would need a second lookup.', 'Adding an edge to an adjacency list.'),
      N(5, 'Files the highway under city b, leading to a.', 'Highways work in both directions.', 'push adds the pair [a, toll].', 'Leaving this out would make the graph one-way and miss trips.', 'Adding the reverse edge of an undirected graph.'),
      N(7, 'Creates seen, one false per city.', 'A trip may not visit a city twice, so the search must know which cities are on the current trip.', 'new Array(n).fill(false).', 'A bitmask number holds the same facts in one integer, as the dp version does.', 'Tracking the current path in a backtracking search.'),
      N(8, 'Starts best at -1, the answer when no trip exists.', 'If no trip of exactly k highways exists, -1 must be returned.', 'Any real trip costs at least 0, so it replaces -1.', 'A separate "found" flag would also work.', 'A running maximum with a sentinel.'),
      N(9, 'Defines dfs: extend the trip from city, with left highways still to cross and cost paid so far.', 'Each call is one city on the trip; the call stack is the trip.', 'The three arguments are everything the search needs besides seen.', 'An explicit stack of states would replace the recursion.', 'Depth-first search with backtracking.'),
      N(10, 'Checks whether no highways are left to cross.', 'Then the trip has exactly k highways and is complete.', 'left counts down from k by one per highway.', 'Counting up and comparing with k is the same test.', 'The base case of a recursive search.'),
      N(11, 'Keeps the larger of best and this trip\'s cost.', 'This is a complete trip; the answer is the largest such cost.', 'Math.max returns the bigger number.', 'Collecting every trip and taking the max at the end costs memory.', 'Recording a candidate answer at a leaf of the search.'),
      N(12, 'Returns from this call.', 'A complete trip must not grow any longer.', 'A bare return goes back to the caller.', 'Without it the trip would continue past k highways.', 'Stopping recursion at the base case.'),
      N(14, 'Tries each highway leaving city.', 'Any of them could be the next leg of the trip.', 'adj[city] lists [neighbour, toll] pairs.', 'Scanning all highways each time would be slower.', 'Expanding a node in a depth-first search.'),
      N(15, 'Checks that the city u is not already on the trip.', 'The trip may visit each city at most once.', 'seen[u] is true for cities on the current trip.', 'Without the check the search could loop between two cities forever.', 'Avoiding revisits in a path search.'),
      N(16, 'Marks u as on the trip.', 'Deeper calls must not come back to u.', 'seen[u] becomes true.', 'Passing a copied set into each call avoids undoing but costs more memory.', 'The "choose" step of backtracking.'),
      N(17, 'Searches onward from u with one highway fewer and the toll added.', 'Every trip that continues through u is explored by this call.', 'Recursion with left - 1 and cost + toll.', 'Returning the best cost from dfs instead of using a shared best also works.', 'The "explore" step of backtracking.'),
      N(18, 'Unmarks u now that every trip through it was tried.', 'Other trips from this city may still pass through u later, in a different order.', 'seen[u] becomes false again.', 'Forgetting to unmark would silently skip valid trips.', 'The "un-choose" step of backtracking.'),
      N(22, 'Tries every city as the start of the trip.', 'The best trip may start anywhere.', 's runs from 0 to n - 1.', 'Starting only at city 0 would miss trips that do not touch it.', 'Launching a search from every source.'),
      N(23, 'Marks the start city as on the trip.', 'The trip may not come back to where it started.', 'seen[s] becomes true.', 'Marking inside dfs on entry is the other common style.', 'Setting up a backtracking search.'),
      N(24, 'Searches every trip that starts at s and crosses k highways.', 'The call explores all of them and updates best.', 'dfs(s, k, 0): no highways crossed yet, nothing paid.', 'A dp over sets of cities avoids repeating the same sub-trips.', 'Running the search from one source.'),
      N(25, 'Unmarks the start city.', 'The next start must see a clean seen array.', 'seen[s] becomes false.', 'Recreating seen for every start would also work.', 'Cleaning up after a search.'),
      N(27, 'Returns the best total, or -1 if no trip existed.', 'Every trip from every start has been tried.', 'best still holds -1 if no trip of k highways was found.', 'Returning the trip itself would need the path recorded at the leaf.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n!)', space: 'O(n + m)', reason: 'In the worst case the search follows every ordering of distinct cities, up to n! trips; it stores the adjacency list (m highways) and a path of at most n cities.' },
  },
  optimal: {
    name: 'Dynamic programming over sets of visited cities (bitmask dp)',
    idea: 'Only two facts about a partial trip matter for its future: which cities it has visited and where it ends. Let dp[mask][v] be the largest toll of a trip visiting exactly the cities in mask and ending at v. Grow trips one highway at a time in increasing mask order; trips of k highways (k + 1 cities) give the answer.',
    watch: ['v', 'mask', 'used', 'ends', 'u', 'toll', 'nxt', 'dp', 'best'],
    listing: `function solve({ n, highways, k }) {
  if (k >= n) {
    return -1;
  }
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b, toll] of highways) {
    adj[a].push([b, toll]);
    adj[b].push([a, toll]);
  }
  const dp = Array.from({ length: 1 << n }, () => new Array(n).fill(-1));
  for (let v = 0; v < n; v++) {
    dp[1 << v][v] = 0;
  }
  let best = -1;
  for (let mask = 1; mask < 1 << n; mask++) {
    const used = mask.toString(2).split('1').length - 2;
    if (used > k) {
      continue;
    }
    const ends = dp[mask].flatMap((x, w) => (x >= 0 ? [w] : []));
    for (const v of ends) {
      if (used === k) {
        best = Math.max(best, dp[mask][v]);
        continue;
      }
      for (const [u, toll] of adj[v]) {
        if ((mask >> u) & 1) {
          continue;
        }
        const nxt = mask | (1 << u);
        dp[nxt][u] = Math.max(dp[nxt][u], dp[mask][v] + toll);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Checks whether k is at least the number of cities.', 'A trip of k highways visits k + 1 different cities, which is impossible when k >= n.', 'One comparison before any work.', 'The dp would find nothing anyway, but this saves building the table (and in the original k can be 50 with 15 cities).', 'Rejecting impossible inputs up front.'),
      N(3, 'Returns -1: no trip can be that long.', 'There are not enough distinct cities.', 'An early return with the "none" answer.', 'Letting the loops run would also end with -1, after wasted work.', 'An early exit for an impossible case.'),
      N(5, 'Creates adj, an empty list of highways for every city.', 'Extending a trip needs the highways leaving its end city.', 'Array.from with a function makes n separate arrays.', 'An n × n toll matrix would also work for so few cities.', 'Building an adjacency list for a graph.'),
      N(6, 'Visits each highway [a, b, toll].', 'Each highway is filed under both cities.', 'Destructuring names the two cities and the toll.', 'Nothing simpler reads the edge list.', 'Loading an edge list into an adjacency list.'),
      N(7, 'Files the highway under a, leading to b.', 'A trip ending at a can extend to b.', 'push adds [b, toll].', 'Storing only the neighbour would need the toll looked up later.', 'Adding an edge to an adjacency list.'),
      N(8, 'Files the highway under b, leading to a.', 'Highways run both ways.', 'push adds [a, toll].', 'Leaving it out would make every highway one-way.', 'Adding the reverse edge of an undirected graph.'),
      N(10, 'Creates dp: one row per set of cities (as a bitmask), one column per end city, all -1.', 'dp[mask][v] will hold the best toll of a trip over exactly the cities in mask that ends at v; -1 means no such trip.', '1 << n rows, because a mask has one bit per city; each row is a fresh array of n entries.', 'A map keyed by (mask, v) would store only reachable states but is slower.', 'Setting up a bitmask dp table.'),
      N(11, 'Visits each city v to seed the table.', 'Every city on its own is a trip with no highways.', 'v runs from 0 to n - 1.', 'Seeding inside the main loop is possible but less clear.', 'Initialising the base states of a dp.'),
      N(12, 'Records that a trip of just city v costs 0.', 'This is where every longer trip starts.', 'The mask 1 << v has only v\'s bit set.', 'Starting from one-highway trips would need the highways scanned here instead.', 'The base case of a bitmask dp.'),
      N(14, 'Starts best at -1, the answer when no trip of k highways exists.', 'Only states with exactly k highways may change it.', 'Any real toll total is at least 0.', 'Scanning the finished table for the answer is the alternative.', 'A running maximum with a sentinel.'),
      N(15, 'Visits every set of cities, mask, in increasing order.', 'Extending a trip adds a bit, so the new mask is always larger: every state is final before it is extended.', 'mask runs from 1 to 2^n - 1.', 'Visiting masks by number of bits works too but needs sorting them.', 'The outer loop of a subset dp.'),
      N(16, 'Works out used, the number of highways a trip over mask has crossed.', 'A trip over c cities crosses c - 1 highways.', 'Counting the 1 bits by splitting the binary text on "1" and subtracting 2 (one for the extra piece, one for the start city).', 'A bit-count loop or a precomputed popcount table is faster.', 'Counting the set bits of a mask.'),
      N(17, 'Checks whether trips over mask already have more than k highways.', 'Such trips are too long to matter.', 'A single comparison, used > k.', 'Without the skip the answer is unchanged but more work is done.', 'Pruning states that cannot lead to the answer.'),
      N(18, 'Skips this set of cities.', 'Nothing useful can come from it.', 'continue moves to the next mask.', 'Wrapping the rest in an if would nest the code deeper.', 'Skipping a pruned state.'),
      N(20, 'Lists ends: the cities where some trip over mask ends.', 'Only trips that exist can be extended or counted, so the other end cities are skipped at once.', 'flatMap keeps the index w of every entry that is not -1.', 'Looping over all n cities and skipping the -1 entries does the same with more steps.', 'Iterating only over reachable dp states.'),
      N(21, 'Visits each end city v of a trip over mask.', 'The future of a trip depends on where it ends.', 'for...of over the list just built.', 'Iterating over the set bits of mask would also include cities where no trip ends.', 'The inner loop over the second dp dimension.'),
      N(22, 'Checks whether this trip already has exactly k highways.', 'Then it is a finished trip: count it, and do not extend it.', 'An exact comparison, used === k.', 'Extending it would only build trips that are too long.', 'Reading the answer out of the dp states.'),
      N(23, 'Keeps the larger of best and this trip\'s toll.', 'The answer is the largest toll over all finished trips.', 'Math.max with dp[mask][v].', 'Taking the max over the table afterwards is the same.', 'Updating a running maximum.'),
      N(24, 'Moves on without extending this finished trip.', 'A trip of k highways must not grow.', 'continue moves to the next v.', 'The used > k check would also prune its extensions later, after wasted work.', 'Stopping at the target length.'),
      N(26, 'Tries each highway leaving v.', 'Each one may extend the trip by one leg.', 'adj[v] lists [neighbour, toll] pairs.', 'Scanning all highways each time would be slower.', 'Expanding a dp state along graph edges.'),
      N(27, 'Checks whether city u is already on the trip.', 'A trip may not visit a city twice.', '(mask >> u) & 1 reads u\'s bit of the mask.', 'mask & (1 << u) is the same test.', 'Testing membership in a bitmask set.'),
      N(28, 'Skips this highway.', 'Crossing it would revisit a city.', 'continue moves to the next highway.', 'An if around the update says the same.', 'Skipping an invalid extension.'),
      N(30, 'Works out nxt, the set of cities after crossing to u.', 'The new trip visits everything in mask plus u.', 'mask | (1 << u) switches u\'s bit on.', 'Adding 1 << u gives the same since the bit was off.', 'Adding an element to a bitmask set.'),
      N(31, 'Improves dp[nxt][u] if this trip plus the toll beats what is stored.', 'Several trips can reach the same set and end; only the best matters for the future.', 'Math.max of the stored value and dp[mask][v] + toll.', 'Storing every trip instead is the brute force\'s cost.', 'The transition of a bitmask dp.'),
      N(35, 'Returns the best toll of a k-highway trip, or -1.', 'Every reachable state has been processed.', 'best stays -1 when no state with k highways was ever reached.', 'Returning the trip itself would need parent pointers in the table.', 'Reading out the final dp answer.'),
    ],
    complexity: { time: 'O(2^n · n²)', space: 'O(2^n · n)', reason: 'There are 2^n sets times n end cities, and each state tries at most n - 1 highways; the table holds one number per (set, end city) pair.' },
  },
  teaching: {
    statement: 'There are n cities joined by two-way highways, each with a toll. Plan a trip that crosses exactly k highways, may start in any city, and never visits a city twice. Return the largest total toll such a trip can have, or -1 if no trip of exactly k highways exists.',
    inputFormat: 'n: the number of cities (numbered 0 to n - 1). highways: one per line, "city city toll". k: the number of highways the trip must cross.',
    outputFormat: 'One number: the largest total toll, or -1.',
    intuition: 'Two partial trips that visited the same cities and stand in the same city have exactly the same futures, so only the more expensive one matters. With at most 15 cities, the set of visited cities fits in a bitmask, and the pair (set, current city) is a small dp state.',
    bruteForce: 'Depth-first search from every city over all trips with no repeated city, stopping at k highways and keeping the best total. Up to n! trips.',
    optimal: 'dp[mask][v] = best toll of a trip over the cities in mask ending at v. Extend each state along every highway to an unvisited city, in increasing mask order; the answer is the best state with k + 1 cities. O(2^n · n²) time.',
    edgeCases: ['k >= n → -1 at once: a trip of k highways needs k + 1 different cities.', 'Only one highway and k = 1 → that highway\'s toll.', 'Tolls of 0 are real trips: a total of 0 is not the same as -1.', 'Cities with no highways can never be on a trip.'],
    mistakes: ['Allowing a city to be visited twice (forgetting to mark it, or to unmark it when backtracking).', 'Treating highways as one-way and filing them under one city only.', 'Using 0 as the "no trip" marker, which confuses it with a trip of total toll 0.', 'Counting cities instead of highways: k highways means k + 1 cities.'],
    hints: ['What must you know about a partial trip to decide how it can continue?', 'If two partial trips visited the same cities and end in the same place, which one can you forget?', 'How many cities does a trip of k highways visit? What if that is more than n?'],
    interview: 'Start with the backtracking search and its n! cost. Then note that only (visited set, current city) matters and n ≤ 15 makes a bitmask possible; define the state, the transition and the order. Mention the quick -1 when k >= n.',
  },
  examples: [
    { name: 'Two-highway trip', raw: { n: '4', highways: '0 1 4\n1 2 3\n2 3 5\n0 3 1', k: '2' }, why: 'The best two-leg trip goes 1 → 2 → 3 for 3 + 5 = 8.' },
    { name: 'Trip too long', raw: { n: '3', highways: '0 1 2\n1 2 7', k: '3' }, why: 'Three highways would need four different cities; only three exist, so -1 at once.' },
    { name: 'One highway, k = 1', raw: { n: '2', highways: '0 1 9', k: '1' }, why: 'The smallest case: the only trip crosses the only highway.' },
    { name: 'No trip of that length', raw: { n: '4', highways: '0 1 5\n2 3 6', k: '2' }, why: 'Two separate pairs of cities: no trip of two highways exists, so -1 although k < n.' },
    { name: 'Five cities, a free highway', raw: { n: '5', highways: '0 1 0\n1 2 10\n2 3 4\n3 4 8\n1 3 2\n0 4 6', k: '3' }, why: 'Zero tolls count as real trips; the dp has to compare many three-leg trips over five cities.' },
  ],
  generate(rand) {
    // Mostly 2-3 cities: the dp visits every one of the 2^n sets of cities. One in four uses four or five.
    const n = rand() < 0.75 ? randInt(rand, 2, 3) : randInt(rand, 4, 5);
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push([a, b]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as [number, number];
      pairs[i] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, 1, Math.min(6, pairs.length));
    const hi = rand() < 0.5 ? 9 : 100;
    const lines = pairs.slice(0, m).map(([a, b]) => `${S(a)} ${S(b)} ${S(randInt(rand, 0, hi))}`);
    const k = rand() < 0.8 ? randInt(rand, 1, n - 1) : randInt(rand, 1, 6);
    return { n: S(n), highways: lines.join('\n'), k: S(k) };
  },
});
