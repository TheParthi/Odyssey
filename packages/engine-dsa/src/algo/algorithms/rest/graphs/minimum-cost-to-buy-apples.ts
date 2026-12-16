import type { Parsed, Viz } from '../../../types.js';
import { graphViz, trueAt } from '../../graph/kit.js';
import { N, S, doocs, err, gridViz, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Road = [number, number, number];

interface In {
  readonly n: number;
  readonly roads: Road[];
  readonly appleCost: number[];
  readonly k: number;
}

const MAX_N = 6;
const MAX_ROADS = 8;

/** One "a b cost" per line (or separated by semicolons). */
function roadLines(raw: string | undefined, n: number): Parsed<Road[]> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('roads', 'Enter at least one road: two cities and a cost, like 0 1 4.');
  if (parts.length > MAX_ROADS) return err('roads', `${S(parts.length)} roads is over the limit of ${S(MAX_ROADS)}.`);
  const out: Road[] = [];
  const seen = new Set<string>();
  for (const [i, p] of parts.entries()) {
    const m = /^(\d+)[\s,]+(\d+)[\s,]+(\d+)$/.exec(p);
    if (m === null) return err('roads', `Road ${S(i + 1)} ("${p}") should be three whole numbers: city, city, cost.`);
    const a = Number(m[1]);
    const b = Number(m[2]);
    const c = Number(m[3]);
    if (a >= n || b >= n) return err('roads', `Road ${S(i + 1)}: cities are numbered 0 to ${S(n - 1)}.`);
    if (a === b) return err('roads', `Road ${S(i + 1)} joins a city to itself; that is not allowed.`);
    if (c < 1 || c > 50) return err('roads', `Road ${S(i + 1)}: the cost ${S(c)} must be from 1 to 50.`);
    const key = `${S(Math.min(a, b))}-${S(Math.max(a, b))}`;
    if (seen.has(key)) return err('roads', `Road ${S(i + 1)}: cities ${S(a)} and ${S(b)} already have a road; each pair may have one.`);
    seen.add(key);
    out.push([a, b, c]);
  }
  return { ok: true, input: out };
}

const header = solveNote(
  'returns, for every city, the cheapest total for leaving it, buying one apple somewhere and coming back',
  'n, roads ([a, b, cost] triples), appleCost (price per city) and k (the return-trip multiplier)',
  'A plain function is enough; the road map is built inside it.',
  'Choosing where to shop when travel costs count: nearest pharmacy, cheapest fuel worth the detour.',
);

const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? x : Infinity)) : []);
const fmt = (x: number): string => (Number.isFinite(x) ? S(x) : '∞');

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['dist'])) {
    const dist = (v['dist'] as unknown[]).map(nums);
    const i = at(v['i']);
    const j = at(v['j']);
    const via = at(v['via']);
    return gridViz(
      dist.map((row) => row.map(fmt)),
      {
        tones: dist.map((row, r) => row.map((x, c) => (via !== null && (r === via || c === via) && i !== null ? ('on' as const) : Number.isFinite(x) ? ('done' as const) : ('muted' as const)))),
        current: i !== null && j !== null && i < input.n && j < input.n ? [i, j] : null,
        rowLabels: dist.map((_, r) => `from ${S(r)}`),
        colLabels: dist.map((_, c) => `to ${S(c)}`),
        depsLabel: 'road costs between cities',
      },
    );
  }
  const best = nums(v['best']);
  const done = Array.isArray(v['done']) ? (v['done'] as unknown[]).map((x) => x === true) : [];
  const u = at(v['u']);
  const edge = Array.isArray(v['edge']) && u !== null && typeof v['edge'][0] === 'number' ? ([u, v['edge'][0]] as [number, number]) : null;
  const g = graphViz(input.n, input.roads.map(([a, b]) => [a, b] as [number, number]), {
    current: u,
    settled: trueAt(done),
    dist: best.length === input.n ? best.map((x) => (Number.isFinite(x) ? x : null)) : input.appleCost,
    edge,
    frontierLabel: 'Not settled',
    frontier: best.length === input.n ? best.flatMap((_, x) => (done[x] === true ? [] : [S(x)])) : [],
  });
  return { ...g, edges: input.roads.map(([a, b, w]) => ({ u: a, v: b, w })) } as Viz;
}

export const minimumCostToBuyApples = problem<In, number[]>({
  id: 'minimum-cost-to-buy-apples',
  title: 'Minimum Cost to Buy Apples',
  source: restCredit(574, 'Minimum Cost to Buy Apples', [
    tufPage('minimum-cost-to-buy-apples', 'Minimum Cost to Buy Apples'),
    doocs(2473, 'Minimum Cost to Buy Apples'),
    leetcode('minimum-cost-to-buy-apples', 2473, 'Minimum Cost to Buy Apples'),
  ]),
  family: 'graph',
  catalogueIds: ['t0574'],
  fields: [
    { name: 'n', label: 'Number of cities', hint: `Cities are numbered 0 to n − 1. 2 to ${S(MAX_N)}.` },
    { name: 'roads', label: 'Roads', hint: `One road per line: city, city, cost (like 0 1 4). Two-way, cost 1 to 50, up to ${S(MAX_ROADS)} roads.`, multiline: true },
    { name: 'appleCost', label: 'Apple price in each city', hint: 'n whole numbers from 1 to 100, city 0 first.' },
    { name: 'k', label: 'Return multiplier k', hint: 'A whole number from 1 to 5. The way back costs k times the road costs.' },
  ],
  limits: `2–${S(MAX_N)} cities, 1–${S(MAX_ROADS)} two-way roads with cost 1–50, apple prices 1–100, k 1–5. (The original numbers cities from 1 and allows 1000 cities, 2000 roads, costs up to 10⁵ and k up to 100; here cities are numbered from 0 and the sizes keep every step visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const roads = roadLines(raw['roads'], n.input);
    if (!roads.ok) return roads;
    const cost = intList(raw['appleCost'], 'appleCost', { min: 1, max: MAX_N, lo: 1, hi: 100 });
    if (!cost.ok) return cost;
    if (cost.input.length !== n.input) return err('appleCost', `Give exactly ${S(n.input)} prices, one per city; ${S(cost.input.length)} were given.`);
    const k = intValue(raw['k'], 'k', 1, 5);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, roads: roads.input, appleCost: cost.input, k: k.input } };
  },
  oracle({ n, roads, appleCost, k }) {
    const out: number[] = [];
    for (let s = 0; s < n; s++) {
      const d = new Array<number>(n).fill(Infinity);
      d[s] = 0;
      for (let pass = 0; pass < n; pass++) {
        for (const [a, b, w] of roads) {
          if ((d[a] as number) + w < (d[b] as number)) d[b] = (d[a] as number) + w;
          if ((d[b] as number) + w < (d[a] as number)) d[a] = (d[b] as number) + w;
        }
      }
      out.push(Math.min(...appleCost.map((p, t) => p + (k + 1) * (d[t] as number))));
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic,
  brute: {
    name: 'All-pairs distances (Floyd-Warshall), then try every shop',
    idea: 'Work out the cheapest road cost between every pair of cities with Floyd-Warshall: allow one more city at a time as a stop-over and improve any pair that gets cheaper through it. Then each city tries buying in every city j: price at j plus the trip there and back, (k + 1) times the distance.',
    watch: ['dist', 'via', 'i', 'j', 'a', 'b', 'cost', 'best', 'answer'],
    listing: `function solve({ n, roads, appleCost, k }) {
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  let i = 0;
  let j = 0;
  let via = 0;
  let a = 0;
  let b = 0;
  let cost = 0;
  let best = 0;
  const answer = [];
  for (i = 0; i < n; i++) {
    dist[i][i] = 0;
  }
  for ([a, b, cost] of roads) {
    dist[a][b] = cost;
    dist[b][a] = cost;
  }
  for (via = 0; via < n; via++) {
    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) {
        if (dist[i][via] + dist[via][j] < dist[i][j]) {
          dist[i][j] = dist[i][via] + dist[via][j];
        }
      }
    }
  }
  for (i = 0; i < n; i++) {
    best = Infinity;
    for (j = 0; j < n; j++) {
      best = Math.min(best, appleCost[j] + (k + 1) * dist[i][j]);
    }
    answer.push(best);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Builds dist, an n × n table of road costs, all Infinity for now.', 'Infinity means "no known way yet"; roads and stop-overs will lower the entries.', 'Array.from makes n separate rows, each filled with Infinity.', 'fill with one shared row would make all rows change together.', 'Setting up an all-pairs distance table.'),
      N(3, 'Declares i, the "from" city.', 'Declared before the loops so the picture can show it every step.', 'Starts at 0; the loops reset it.', 'let inside the for header would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(4, 'Declares j, the "to" city.', 'Pairs with i to name one cell of the table.', 'Starts at 0; the loops reset it.', 'Same reason as i.', 'Keeping loop variables visible for tracing.'),
      N(5, 'Declares via, the stop-over city being allowed.', 'Floyd-Warshall adds one stop-over city per round.', 'Starts at 0; the outer loop sets it.', 'Same reason as i.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Declares a, the first city of a road.', 'The road loop fills it for each road.', 'Starts at 0 until the first road.', 'Destructuring with const in the loop header would hide it.', 'Keeping loop values visible for tracing.'),
      N(7, 'Declares b, the second city of a road.', 'Together with a it names the road.', 'Starts at 0 until the first road.', 'Same reason as a.', 'Keeping loop values visible for tracing.'),
      N(8, 'Declares cost, the price of using a road.', 'It becomes the starting distance between a and b.', 'Starts at 0 until the first road.', 'Same reason as a.', 'Keeping loop values visible for tracing.'),
      N(9, 'Declares best, the cheapest total for the city being finished.', 'Each city keeps the cheapest shop found so far.', 'Starts at 0; reset to Infinity for each city.', 'A const inside the loop would hide it between passes.', 'A running minimum.'),
      N(10, 'Creates answer, the list of results, one per city.', 'The task returns a total for every starting city.', 'An empty array; push adds results in city order.', 'new Array(n) with index writes works too.', 'Collecting one result per item.'),
      N(11, 'Visits every city to set its distance to itself.', 'Staying put costs nothing.', 'i runs from 0 to n - 1.', 'Filling the diagonal inside the Array.from would be shorter but harder to read.', 'Initialising an all-pairs table.'),
      N(12, 'Sets the distance from city i to itself to 0.', 'Buying in your own city needs no travel.', 'A plain assignment on the diagonal.', 'Leaving it Infinity would forbid buying at home.', 'The zero diagonal of a distance table.'),
      N(14, 'Takes each road and names its cities and cost.', 'Each road is a direct way between two cities.', 'Array destructuring into a, b and cost.', 'An index loop over roads works the same.', 'Loading edges into a distance table.'),
      N(15, 'Sets the a-to-b distance to the road cost.', 'Taking the road directly is one way to get there.', 'A plain assignment into dist[a][b].', 'With repeated roads, Math.min would be needed; here pairs are unique.', 'Loading an edge.'),
      N(16, 'Sets the b-to-a distance to the same cost.', 'Roads are two-way.', 'The mirror of the line above.', 'A one-way road would leave this line out.', 'Loading an undirected edge.'),
      N(18, 'Allows city via as a stop-over, one city per round.', 'After round via, every distance using only stop-overs 0…via is right.', 'via runs from 0 to n - 1, and must be the outermost loop.', 'Putting via innermost gives wrong answers: the classic Floyd-Warshall slip.', 'The outer loop of Floyd-Warshall.'),
      N(19, 'Picks the "from" city i.', 'Every pair (i, j) may improve through via.', 'i runs over all cities.', 'Skipping i === via saves a little work.', 'The middle loop of Floyd-Warshall.'),
      N(20, 'Picks the "to" city j.', 'Every pair is checked in each round.', 'j runs over all cities.', 'Using symmetry (only j > i) halves the work for two-way roads.', 'The inner loop of Floyd-Warshall.'),
      N(21, 'Checks whether going i → via → j is cheaper than the best known i → j.', 'A cheaper route through via should replace the old distance.', 'Adds two table entries and compares; Infinity + anything stays Infinity.', 'Math.min in one assignment does the same, without the visible test.', 'The relaxation step of Floyd-Warshall.'),
      N(22, 'Records the cheaper route through via.', 'This is now the best known i → j distance.', 'dist[i][j] = dist[i][via] + dist[via][j].', 'Storing via as well would let the route be rebuilt.', 'Improving a distance.'),
      N(27, 'Visits every city as the starting point.', 'The answer has one total per city.', 'i runs from 0 to n - 1.', 'Computing all answers in one pass needs the multi-source idea of the optimal method.', 'Producing one result per item.'),
      N(28, 'Resets best to Infinity for city i.', 'Any real shop will be cheaper than that.', 'A plain assignment.', 'Starting with the home price appleCost[i] works too, since dist[i][i] is 0.', 'Starting a running minimum.'),
      N(29, 'Tries buying in each city j.', 'Any city might be the cheapest place once travel is counted.', 'j runs over all cities.', 'Only cities reachable from i matter; others give Infinity and lose anyway.', 'Trying every option.'),
      N(30, 'Keeps the smaller of best and the total for shop j.', 'The total is the price at j plus going there once and coming back k times as expensive.', 'appleCost[j] + (k + 1) * dist[i][j], then Math.min.', 'Writing k * dist twice plus dist once spells out the same thing.', 'Updating a running minimum.'),
      N(32, 'Adds city i\'s cheapest total to the answer.', 'Every shop has been tried for this city.', 'push appends best.', 'Writing answer[i] = best works the same.', 'Collecting one result per item.'),
      N(34, 'Returns the totals, city 0 first.', 'Every city now has its cheapest round trip.', 'answer holds n numbers.', 'Returning the chosen shops too would answer a bigger question.', 'The end of an all-pairs method.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'Floyd-Warshall runs three nested loops over the n cities; the n × n table dominates memory. Trying every shop for every city adds only n².' },
  },
  optimal: {
    name: 'One Dijkstra from every shop at once',
    idea: 'Flip the question: instead of each city searching for a shop, let every city start with its own apple price as its cost, and spread that cost along roads, each road costing (k + 1) times its price. A single Dijkstra run with all cities as starting points settles every city\'s cheapest total.',
    watch: ['adj', 'a', 'b', 'cost', 'best', 'done', 'u', 'x', 'edge'],
    listing: `function solve({ n, roads, appleCost, k }) {
  const adj = Array.from({ length: n }, () => []);
  let a = 0;
  let b = 0;
  let cost = 0;
  for ([a, b, cost] of roads) {
    adj[a].push([b, cost]);
    adj[b].push([a, cost]);
  }
  const best = appleCost.slice();
  const done = new Array(n).fill(false);
  let round = 0;
  let u = -1;
  let x = 0;
  let edge = [];
  for (round = 0; round < n; round++) {
    u = -1;
    for (x = 0; x < n; x++) {
      if (!done[x] && (u === -1 || best[x] < best[u])) {
        u = x;
      }
    }
    done[u] = true;
    for (edge of adj[u]) {
      if (best[u] + (k + 1) * edge[1] < best[edge[0]]) {
        best[edge[0]] = best[u] + (k + 1) * edge[1];
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates an empty road list for every city.', 'Dijkstra needs each city\'s roads at hand when the city is settled.', 'Array.from with a function gives n separate empty arrays.', 'fill([]) would share one array between all cities, a classic bug.', 'Building adjacency lists for a weighted graph.'),
      N(3, 'Declares a, the first city of a road.', 'The road loop fills it; the picture can show it.', 'Starts at 0 until the first road.', 'Destructuring with const in the loop header would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(4, 'Declares b, the second city of a road.', 'Together with a it names the road.', 'Starts at 0 until the first road.', 'Same reason as a.', 'Keeping loop values visible for tracing.'),
      N(5, 'Declares cost, the price of the road.', 'Stored with each neighbour so Dijkstra can add it.', 'Starts at 0 until the first road.', 'Same reason as a.', 'Keeping loop values visible for tracing.'),
      N(6, 'Takes each road and names its cities and cost.', 'Every road goes into the lists of both its cities.', 'Array destructuring into a, b and cost.', 'An index loop over roads works the same.', 'Loading edges into adjacency lists.'),
      N(7, 'Adds [b, cost] to a\'s road list.', 'From a, this road leads to b at this price.', 'push appends a small pair.', 'A cost table n × n would waste memory on sparse maps.', 'Storing a weighted edge.'),
      N(8, 'Adds [a, cost] to b\'s road list.', 'Roads are two-way.', 'The mirror of the line above.', 'A one-way road would leave this line out.', 'Storing an undirected edge.'),
      N(10, 'Starts each city\'s best total at its own apple price.', 'Buying at home needs no travel, so every city is a starting point with that cost.', 'slice copies appleCost so the input is not changed.', 'Adding a fake source joined to every city by an edge of its price is the textbook form of the same idea.', 'Multi-source shortest paths.'),
      N(11, 'Marks every city as not settled yet.', 'A settled city\'s total is final and is never lowered again.', 'An array of n false values.', 'A priority queue with lazy deletion replaces these flags on large inputs.', 'The settled set of Dijkstra\'s algorithm.'),
      N(12, 'Declares round, the count of cities settled.', 'Each round settles exactly one city, so n rounds settle all.', 'Starts at 0; the for loop counts it.', 'A while loop until all are done works too.', 'Counting the rounds of array-based Dijkstra.'),
      N(13, 'Declares u, the city settled this round.', 'It is the unsettled city with the smallest total.', 'Starts at -1 meaning none chosen.', 'A heap would hand u over directly.', 'Picking the next node in Dijkstra.'),
      N(14, 'Declares x, the city being compared while picking u.', 'Declared before the loop so the picture can show it.', 'Starts at 0; the scan resets it.', 'let inside the for header would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Declares edge, the road being tried from u.', 'Each road may lower its other city\'s total.', 'Starts as an empty array.', 'for (const edge of …) would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(16, 'Runs n rounds, settling one city each time.', 'After n rounds every city has its final total.', 'round counts from 0 to n - 1.', 'Stopping early when the smallest is Infinity cannot happen here: every city starts finite.', 'The main loop of array-based Dijkstra.'),
      N(17, 'Forgets the previous choice: u = -1.', 'This round must pick afresh among unsettled cities.', 'A plain assignment.', 'Starting u at the first unsettled city needs a separate search.', 'Resetting a running minimum.'),
      N(18, 'Scans every city to find the cheapest unsettled one.', 'Dijkstra always settles the smallest total next.', 'x runs from 0 to n - 1.', 'A binary heap finds it in O(log n) instead of O(n).', 'Selecting the minimum by a linear scan.'),
      N(19, 'Checks whether x is unsettled and cheaper than the current pick.', 'Only unsettled cities are candidates, and the smallest wins.', 'done[x] false, then u unset or best[x] smaller.', 'Using <= would pick the later of equal cities; either is correct.', 'Keeping the minimum of a scan.'),
      N(20, 'Makes x the current pick.', 'It is the cheapest unsettled city seen so far.', 'A plain assignment u = x.', 'Storing the value too would save a lookup.', 'Updating a running minimum.'),
      N(23, 'Settles city u: its total is final.', 'Every other unsettled city costs at least as much, and roads only add cost, so nothing can beat it.', 'Sets done[u] to true.', 'Settling before the scan finishes would pick the wrong city.', 'The greedy step of Dijkstra.'),
      N(24, 'Tries each road leaving u.', 'A neighbour may get a cheaper total by buying where u buys.', 'for…of fills edge with [city, cost].', 'Reading the whole road list each time would cost m per city.', 'Relaxing the edges of a settled node.'),
      N(25, 'Checks whether going to u\'s shop beats the neighbour\'s current total.', 'Travelling the road there and k times as expensive back adds (k + 1) × its cost.', 'best[u] + (k + 1) * edge[1] against best[edge[0]].', 'Scaling every road by k + 1 when building adj would simplify this line.', 'The relaxation step of Dijkstra.'),
      N(26, 'Lowers the neighbour\'s total.', 'Its cheapest known plan is now to buy wherever u buys.', 'Writes the new sum into best[edge[0]].', 'Storing which shop was chosen would let the answer name it.', 'Improving a distance.'),
      N(30, 'Returns every city\'s cheapest total, city 0 first.', 'All cities are settled, so each total is final.', 'best holds n numbers.', 'Copying into a fresh array is unnecessary; best is already new.', 'The end of a Dijkstra run.'),
    ],
    complexity: { time: 'O(n² + m)', space: 'O(n + m)', reason: 'Each of the n rounds scans n cities to pick the next one, and every road is tried twice in total. With a binary heap this becomes O((n + m) log n), better than one Dijkstra per city.' },
  },
  teaching: {
    statement: 'There are n cities joined by two-way roads, each with a travel cost. Every city sells apples at its own price. Starting from a city, you go to any city (possibly your own), buy one apple there, and return to where you started. After buying, every road costs k times as much. For each starting city, find the cheapest total of apple price plus travel there and back.',
    inputFormat: 'n: the number of cities (numbered from 0). roads: one "a b cost" per line. appleCost: n prices, city 0 first. k: the multiplier for the trip back.',
    outputFormat: 'n numbers separated by commas: the cheapest total for starting at city 0, city 1, and so on.',
    intuition: 'Going to j and back costs dist + k × dist = (k + 1) × dist, because the cheapest way back is the same roads reversed. So city i\'s answer is the minimum over j of appleCost[j] + (k + 1) × dist(i, j). That is a shortest path where every city is a possible starting point with its own price as the starting cost.',
    bruteForce: 'Compute all-pairs distances with Floyd-Warshall, then let each city try every shop: O(n³) time and O(n²) memory. Running Dijkstra from every city instead costs O(n·m log m).',
    optimal: 'Run one Dijkstra with every city as a source, starting cost = its apple price, and road weights scaled by (k + 1): O(n² + m) with a scan, O((n + m) log n) with a heap.',
    edgeCases: ['A city cut off from every other city must buy at home.', 'k = 1: the trip back costs the same as the way there.', 'A single road between two cities (the smallest map).', 'Buying at home beats every trip when travel is expensive.'],
    mistakes: ['Counting the trip back at the normal price instead of k times the price.', 'Multiplying only the way back, then forgetting to add the way there.', 'Running Dijkstra from each city when one multi-source run is enough (correct but slower).'],
    hints: ['If the cheapest way to j costs d, what does the cheapest round trip with the k-times return cost?', 'What if every city started a shortest-path search at the same time, each with its own apple price?'],
    interview: 'Point out that the best return route is the best outward route, so the total is price + (k + 1) × distance. Mention per-city Dijkstra first (O(n·m log m)), then the single multi-source Dijkstra; note that Floyd-Warshall is fine only for small n.',
  },
  examples: [
    { name: 'Cheaper to travel', raw: { n: '4', roads: '0 1 2\n1 2 3\n2 3 1\n0 3 6', appleCost: '30, 9, 12, 40', k: '2' }, why: 'Cities 0 and 3 do better buying in a neighbour city; city 2 stays home because the trip to city 1 costs more than it saves.' },
    { name: 'Island city', raw: { n: '3', roads: '0 1 5', appleCost: '4, 50, 7', k: '1' }, why: 'City 2 has no roads, so it buys at home; city 1 travels to city 0.' },
    { name: 'Smallest map', raw: { n: '2', roads: '1 0 1', appleCost: '10, 10', k: '1' }, why: 'One road and k = 1: equal prices make home the best for both.' },
    { name: 'Expensive return', raw: { n: '3', roads: '0 1 4\n1 2 4', appleCost: '60, 25, 3', k: '5' }, why: 'A large k makes trips costly: city 0 still travels to city 1, but city 1 stays home since 3 + 6 × 4 = 27 is more than 25.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push(rand() < 0.5 ? [a, b] : [b, a]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as [number, number];
      pairs[i] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, 1, Math.min(MAX_ROADS, pairs.length));
    const roads = pairs.slice(0, m).map(([a, b]) => `${S(a)} ${S(b)} ${S(randInt(rand, 1, rand() < 0.5 ? 10 : 50))}`);
    const prices = Array.from({ length: n }, () => S(randInt(rand, 1, 100)));
    return { n: S(n), roads: roads.join('\n'), appleCost: prices.join(', '), k: S(randInt(rand, 1, 5)) };
  },
});
