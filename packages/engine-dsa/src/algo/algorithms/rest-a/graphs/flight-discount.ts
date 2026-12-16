import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Flight = [number, number, number];

interface In {
  readonly n: number;
  readonly flights: Flight[];
}

const MAX_N = 5;
const MAX_F = 7;
const INT = /^\d+$/;

const header = solveNote(
  'returns the cheapest total price from city 1 to city n when one flight on the trip may be bought at half price (rounded down)',
  'n (cities 1 to n) and flights (each [u, v, w], a one-way flight from u to v costing w)',
  'A plain function over arrays of distances; no class is needed for one search problem.',
  'Booking a trip with a single discount voucher: which leg should the voucher go on?',
);

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

function picture(v: Vars, input: In): Viz {
  const fix = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const d = Array.isArray(v['d']) ? (v['d'] as unknown[]).map(fix) : Array.from({ length: input.n + 1 }, () => null);
  d[0] = null;
  const done = Array.isArray(v['done']) ? (v['done'] as unknown[]).flatMap((x, k) => (x === true ? [k] : [])) : [];
  const x = typeof v['x'] === 'number' && v['x'] > 0 ? v['x'] : null;
  const u = typeof v['u'] === 'number' ? v['u'] : null;
  const w2 = typeof v['v'] === 'number' ? v['v'] : null;
  const y = typeof v['y'] === 'number' ? v['y'] : null;
  const best = fix(v['best']);
  return {
    kind: 'graph',
    n: input.n + 1,
    edges: input.flights.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: true,
    current: x,
    settled: done,
    frontier: best === null ? [] : [`best so far ${S(best)}`],
    frontierLabel: 'answer (city 0 does not exist; cities are numbered from 1)',
    dist: d,
    edge: u !== null && w2 !== null ? [u, w2] : x !== null && y !== null ? [x, y] : null,
    treeEdges: [],
  };
}

export const flightDiscount = problem<In, number>({
  id: 'flight-discount',
  title: 'Flight Discount',
  source: restCredit(1147, 'Flight Discount', [
    tufPage('flight-discount', 'Flight Discount'),
    page('CSES Problem Set 1195 (a similar task)', 'https://cses.fi/problemset/task/1195', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1147'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 2 to ${S(MAX_N)}. Cities are numbered 1 to n.` },
    { name: 'flights', label: 'Flights', hint: `One flight per line as "u v w": a one-way flight from city u to city v costing w (1 to 1000000000). 1 to ${S(MAX_F)} flights, and city n must be reachable from city 1.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} cities and 1–${S(MAX_F)} one-way flights of price 1 to 10⁹; city n is reachable from city 1. (The original allows 10⁵ cities and 2 · 10⁵ flights; a small map keeps every search readable.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const fl = lines(raw['flights']);
    if (fl.length === 0) return err('flights', 'Enter at least one flight as "u v w".');
    if (fl.length > MAX_F) return err('flights', `${S(fl.length)} flights is over the limit of ${S(MAX_F)}.`);
    const flights: Flight[] = [];
    for (const [i, l] of fl.entries()) {
      const p = l.split(/[\s,]+/);
      if (p.length !== 3 || !p.every((x) => INT.test(x))) return err('flights', `Flight line ${S(i + 1)} ("${l}") should be "u v w", three whole numbers.`);
      const [u, v, w] = p.map(Number) as [number, number, number];
      if (u < 1 || u > n.input || v < 1 || v > n.input) return err('flights', `Flight line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (w < 1 || w > 1_000_000_000) return err('flights', `Flight line ${S(i + 1)}: the price must be from 1 to 1000000000.`);
      flights.push([u, v, w]);
    }
    const seen = new Set<number>([1]);
    const stack = [1];
    while (stack.length > 0) {
      const c = stack.pop() ?? 1;
      for (const [u, v] of flights) {
        if (u === c && !seen.has(v)) {
          seen.add(v);
          stack.push(v);
        }
      }
    }
    if (!seen.has(n.input)) return err('flights', `City ${S(n.input)} cannot be reached from city 1 with these flights; the problem promises a route.`);
    return { ok: true, input: { n: n.input, flights } };
  },
  oracle({ n, flights }) {
    const cost = [Array.from({ length: n + 1 }, () => Number.POSITIVE_INFINITY), Array.from({ length: n + 1 }, () => Number.POSITIVE_INFINITY)];
    cost[0]![1] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (const [u, v, w] of flights) {
        for (const used of [0, 1]) {
          const here = cost[used]![u]!;
          if (here === Number.POSITIVE_INFINITY) continue;
          if (here + w < cost[used]![v]!) {
            cost[used]![v] = here + w;
            changed = true;
          }
          if (used === 0 && here + Math.floor(w / 2) < cost[1]![v]!) {
            cost[1]![v] = here + Math.floor(w / 2);
            changed = true;
          }
        }
      }
    }
    return Math.min(cost[0]![n]!, cost[1]![n]!);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try the voucher on every flight, Bellman–Ford each time',
    idea: 'Pick one flight k to be half price, then find the cheapest route from 1 to n with Bellman–Ford: n - 1 rounds of trying every flight. The best trip puts the voucher on some flight it uses, so the smallest of these m answers is right. It costs m · n · m work.',
    watch: ['best', 'k', 'd', 'round', 'e', 'u', 'v', 'w', 'price'],
    listing: `function solve({ n, flights }) {
  let best = Infinity;
  for (let k = 0; k < flights.length; k++) {
    const d = new Array(n + 1).fill(Infinity);
    d[1] = 0;
    for (let round = 1; round < n; round++) {
      for (let e = 0; e < flights.length; e++) {
        const [u, v, w] = flights[e];
        const price = e === k ? Math.floor(w / 2) : w;
        if (d[u] + price < d[v]) {
          d[v] = d[u] + price;
        }
      }
    }
    if (d[n] < best) {
      best = d[n];
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best, the cheapest trip found so far, at infinity.', 'Any real trip is cheaper, so the first one found replaces it.', 'Infinity compares larger than every number.', 'Starting from the plain shortest path also works, since the voucher never hurts.', 'Keeping a running minimum over several tries.'),
      N(3, 'Chooses flight k to carry the half-price voucher.', 'The best trip uses the voucher on one of its flights; trying each covers that one.', 'k runs over every flight index.', 'Trying only flights on some shortest path would miss better detours.', 'Brute force over one special choice.'),
      N(4, 'Makes the price table d, every city unreached (infinity).', 'Each voucher choice needs its own fresh search.', 'Slot 0 is unused so city numbers are indices.', 'A huge number such as 1e18 also works, but Infinity cannot overflow.', 'Initialising single-source shortest paths.'),
      N(5, 'Sets the price of being at city 1 to 0.', 'The trip starts at city 1 with nothing paid.', 'A plain assignment.', 'Forgetting it leaves every price infinite.', 'The source of a shortest-path search.'),
      N(6, 'Repeats the relaxation n - 1 times.', 'A cheapest route uses at most n - 1 flights, and each round settles at least one more.', 'round counts from 1 up to n - 1.', 'Stopping early when a round changes nothing is a common speed-up.', 'The rounds of Bellman–Ford.'),
      N(7, 'Visits every flight by its index e.', 'The index is needed to know whether this is the voucher flight.', 'e runs from 0 to the number of flights minus one.', 'for...of would hide the index that is compared with k.', 'Scanning all edges in Bellman–Ford.'),
      N(8, 'Reads flight e as from u, to v, price w.', 'The three parts are used in the price and the comparison.', 'Array destructuring of the triple.', 'Writing flights[e][0] each time reads worse.', 'Unpacking a weighted directed edge.'),
      N(9, 'Works out what flight e costs in this try.', 'Only flight k is at half price, rounded down.', 'A conditional expression with Math.floor(w / 2).', 'Using w / 2 without flooring gives fractional prices, which the problem does not allow.', 'Modifying one edge weight for a what-if search.'),
      N(10, 'Checks whether flying u → v is a cheaper way to reach v.', 'A route to u plus this flight is a route to v.', 'Infinity + price stays Infinity, so unreached u never wins.', 'Skipping unreached u explicitly says the same thing.', 'Edge relaxation on a directed edge.'),
      N(11, 'Records the cheaper price for v.', 'A better route to v has been found.', 'd[v] becomes d[u] + price.', 'Keeping a parent too would let the route itself be printed.', 'Edge relaxation on a directed edge.'),
      N(15, 'Checks whether this voucher choice beats the best trip so far.', 'Only the cheapest of all tries is the answer.', 'd[n] is final after all rounds.', 'Math.min in one line does the same without a branch.', 'Updating a running minimum.'),
      N(16, 'Keeps this trip\'s price as the best.', 'It is the cheapest seen over the vouchers tried so far.', 'A plain assignment of d[n].', 'Remembering k as well would tell which flight got the voucher.', 'Updating a running minimum.'),
      N(19, 'Returns the cheapest trip price.', 'Every possible voucher placement has been tried.', 'best holds the minimum over all of them.', 'Returning early is impossible: a later flight may do better.', 'The end of a brute-force search.'),
    ],
    complexity: { time: 'O(m² · n)', space: 'O(n)', reason: 'For each of the m flights, n - 1 Bellman–Ford rounds scan all m flights; one price table of n + 1 slots is alive at a time.' },
  },
  optimal: {
    name: 'Two Dijkstra searches, then try each flight as the cheap middle',
    idea: 'Find the cheapest price from city 1 to every city (forward search) and from every city to city n (search on the reversed flights). A trip that halves flight u → v costs from1[u] + ⌊w / 2⌋ + toN[v]. Take the smallest over all flights. Two searches and one pass over the flights.',
    watch: ['go', 'back', 'dist', 'best', 'round', 'adj', 'd', 'done', 'pass', 'x', 'c', 'y', 'w', 'cost'],
    listing: `function solve({ n, flights }) {
  const go = Array.from({ length: n + 1 }, () => []);
  const back = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of flights) {
    go[u].push([v, w]);
    back[v].push([u, w]);
  }
  const dist = [];
  let best = Infinity;
  for (let round = 0; round < 2; round++) {
    const adj = round === 0 ? go : back;
    const d = new Array(n + 1).fill(Infinity);
    const done = new Array(n + 1).fill(false);
    d[round === 0 ? 1 : n] = 0;
    for (let pass = 1; pass <= n; pass++) {
      let x = -1;
      for (let c = 1; c <= n; c++) {
        if (!done[c] && d[c] < Infinity && (x === -1 || d[c] < d[x])) {
          x = c;
        }
      }
      if (x === -1) {
        break;
      }
      done[x] = true;
      for (const [y, w] of adj[x]) {
        if (d[x] + w < d[y]) {
          d[y] = d[x] + w;
        }
      }
    }
    dist.push(d);
  }
  for (const [x, y, w] of flights) {
    const cost = dist[0][x] + Math.floor(w / 2) + dist[1][y];
    if (cost < best) {
      best = cost;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates go, the outgoing flights of every city.', 'The forward search needs each city\'s flights quickly.', 'Array.from with a factory gives n + 1 separate lists; slot 0 is unused.', 'Array(n + 1).fill([]) would share one list between all cities.', 'Building an adjacency list for a directed graph.'),
      N(3, 'Creates back, the incoming flights of every city.', 'Searching backwards from n needs every flight reversed.', 'A second set of separate lists.', 'Running the forward search from every city instead would cost n times more.', 'Building a reversed graph.'),
      N(4, 'Takes each flight u → v with price w.', 'Every flight goes into both lists.', 'Array destructuring of the triple.', 'Indexing f[0], f[1], f[2] reads the same values.', 'Reading an edge list into a graph.'),
      N(5, 'Adds [v, w] to u\'s outgoing list.', 'From u this flight reaches v for w.', 'push appends the pair.', 'Storing the flight index instead would need another lookup.', 'Recording a directed edge.'),
      N(6, 'Adds [u, w] to v\'s incoming list.', 'Walking backwards, v leads to u for the same price.', 'push on the reversed list.', 'Leaving this out would make the backward search impossible.', 'Recording the reverse of a directed edge.'),
      N(8, 'Creates dist, which will keep both price tables.', 'dist[0] holds prices from city 1, dist[1] prices to city n.', 'An empty array; one table is pushed per round.', 'Two named arrays and two copies of the search would also work.', 'Keeping the results of repeated searches.'),
      N(9, 'Starts best, the cheapest trip, at infinity.', 'It is set before the searches so it exists at every step.', 'Infinity loses to any real price.', 'Starting from dist[0][n] is fine too, since halving never hurts.', 'Keeping a running minimum.'),
      N(10, 'Runs round 0 (forward from 1) and round 1 (backward from n).', 'The same search code serves both directions.', 'round picks the lists and the start city.', 'A helper function called twice does the same.', 'Meet-in-the-middle shortest paths.'),
      N(11, 'Chooses adj, the lists this round walks.', 'Forward uses go; backward uses back.', 'A conditional expression on round.', 'Passing the lists to a helper does the same.', 'Reusing one search for a reversed graph.'),
      N(12, 'Makes the price table d, every city unreached.', 'Infinity means no route found yet.', 'n + 1 slots so city numbers are indices.', 'A huge sentinel works too, but Infinity cannot overflow.', 'Initialising Dijkstra.'),
      N(13, 'Makes done, marking cities whose price is final.', 'Dijkstra settles each city exactly once.', 'n + 1 false flags.', 'A heap with stale-entry checks replaces this on big inputs.', 'Initialising Dijkstra.'),
      N(14, 'Sets the start city\'s price to 0.', 'Round 0 starts at city 1, round 1 at city n.', 'A conditional index picks the start.', 'Two separate assignments in an if/else say the same.', 'Seeding a shortest-path search.'),
      N(15, 'Settles at most one city per pass.', 'There are n cities, so n passes are enough.', 'pass counts from 1 to n; it may stop early.', 'A while loop until nothing is left works the same.', 'The main loop of array-based Dijkstra.'),
      N(16, 'Starts x at -1: no city chosen yet.', 'The scan below picks the cheapest unsettled reached city.', 'A sentinel index.', 'Using Infinity as the comparison value needs a second variable.', 'Selecting a minimum by scanning.'),
      N(17, 'Looks at every city c as a candidate.', 'The next city to settle is the cheapest one still open.', 'c runs from 1 to n.', 'A binary heap finds it in log time; a scan is clearer for a few cities.', 'Selecting a minimum by scanning.'),
      N(18, 'Checks whether c is open, reached, and cheaper than the current choice.', 'Only such a city can be settled next.', 'Three conditions joined with &&; x === -1 accepts the first one.', 'Comparing against Infinity first keeps unreached cities out.', 'Selecting a minimum by scanning.'),
      N(19, 'Makes c the city to settle.', 'It is the cheapest open city seen so far.', 'A plain assignment.', 'Ties keep the lower-numbered city, so traces are repeatable.', 'Selecting a minimum by scanning.'),
      N(22, 'Checks whether no open city is reachable.', 'The remaining cities cannot be reached in this direction.', 'x stayed -1 through the scan.', 'Continuing would index d[-1] and do nothing useful.', 'Stopping a search early.'),
      N(23, 'Stops this round\'s search.', 'Every reachable city is already settled.', 'break leaves the pass loop.', 'Letting the loop run out also ends it, only slower.', 'Stopping a search early.'),
      N(25, 'Marks x as settled.', 'Its price can no longer improve, since prices are positive.', 'done[x] becomes true.', 'Without the mark x could be picked again.', 'Settling a vertex in Dijkstra.'),
      N(26, 'Visits each flight [y, w] out of x in this direction.', 'Each may give a cheaper price for y.', 'for...of over the pair list.', 'Scanning all flights here would cost m per city.', 'Expanding a vertex in Dijkstra.'),
      N(27, 'Checks whether going through x is cheaper for y.', 'x\'s final price plus this flight is a route to (or from) y.', 'A plain comparison.', 'Math.min in one assignment does the same.', 'Edge relaxation.'),
      N(28, 'Records the cheaper price for y.', 'A better route has been found.', 'd[y] becomes d[x] + w.', 'Keeping a parent would let the route be printed.', 'Edge relaxation.'),
      N(32, 'Keeps this round\'s price table.', 'Round 0 gives prices from 1, round 1 prices to n.', 'push appends the finished array.', 'Returning both from a helper does the same.', 'Saving a search result.'),
      N(34, 'Takes each flight x → y with price w.', 'The voucher goes on exactly one flight of the trip.', 'Array destructuring of the triple; x and y are reused as the two ends.', 'Only flights with both ends reachable matter; Infinity sums handle the rest.', 'Trying every edge as the special one.'),
      N(35, 'Prices the trip 1 → x, then x → y at half price, then y → n.', 'The cheapest such trip uses the best route on each side of the flight.', 'Two table lookups plus the floored half price.', 'Infinity on either side keeps unusable flights out.', 'Combining forward and backward distances.'),
      N(36, 'Checks whether this trip beats the best so far.', 'Only the cheapest trip is the answer.', 'A plain comparison.', 'Math.min does the same without a branch.', 'Updating a running minimum.'),
      N(37, 'Keeps this trip\'s price as the best.', 'It is the cheapest found so far.', 'A plain assignment.', 'Saving the flight too would show where the voucher goes.', 'Updating a running minimum.'),
      N(40, 'Returns the cheapest trip price.', 'Every flight has been tried as the half-price one.', 'best holds the minimum.', 'A Dijkstra over (city, voucher used?) states gives the same answer.', 'The end of the combination step.'),
    ],
    complexity: { time: 'O(n² + m)', space: 'O(n + m)', reason: 'Each search picks the next city by scanning n cities, n times, and relaxes every flight once; with a binary heap instead it is O((n + m) log n), fast enough for 10⁵ cities.' },
  },
  teaching: {
    statement: 'There are n cities, numbered 1 to n, and a list of one-way flights, each with a price. You hold one voucher that makes a single flight cost half its price, rounded down. Find the cheapest total price to travel from city 1 to city n. A route always exists.',
    inputFormat: 'n: the number of cities. flights: one flight per line as "u v w", a one-way flight from u to v costing w.',
    outputFormat: 'One number: the cheapest total price, using the voucher on at most one flight.',
    intuition: 'If the voucher goes on flight u → v, the rest of the trip is just the cheapest way from 1 to u and from v to n. So compute prices from city 1 to everything, and from everything to city n (search the reversed flights), then try each flight as the half-price middle.',
    bruteForce: 'Try the voucher on each flight in turn and run a full shortest-path search each time: m searches, far too slow for 2 · 10⁵ flights.',
    optimal: 'Two Dijkstra searches (forward from 1, backward from n), then min over flights of from1[u] + ⌊w / 2⌋ + toN[v]. With a heap: O((n + m) log n). An equivalent method runs one Dijkstra over states (city, voucher used or not). Totals reach about 10¹⁴, so use 64-bit integers.',
    edgeCases: ['Two cities and one flight → its half price.', 'An odd price → halving rounds down.', 'A city that cannot be reached from 1 → its price stays infinite and the search stops early.', 'Prices near 10⁹ on several flights → totals exceed 32-bit integers.'],
    mistakes: ['Halving the cheapest flight of the plain shortest path: the best trip may take a different route with one very expensive flight.', 'Searching backward from n on the original (not reversed) flights.', 'Storing totals in 32-bit integers.'],
    hints: ['Suppose you knew which flight gets the voucher. What would the rest of the trip look like?', 'How can you get the cheapest price from every city to city n with a single search?'],
    interview: 'Offer both standard answers: the forward/backward Dijkstra combination, and Dijkstra on a doubled graph of (city, used) states. Mention positive prices (so Dijkstra is valid), rounding down, and 64-bit totals.',
  },
  examples: [
    { name: 'Voucher on the cheaper-looking route', raw: { n: '4', flights: '1 2 3\n2 4 10\n1 3 8\n3 4 2' }, why: 'Halving the 8 on 1 → 3 gives 4 + 2 = 6, better than halving the 10 on the other route (3 + 5 = 8).' },
    { name: 'A city out of reach', raw: { n: '4', flights: '1 2 6\n2 4 6\n3 2 1' }, why: 'City 3 cannot be reached from city 1, so the forward search stops early; the answer is 3 + 6 = 9.' },
    { name: 'Total past 32 bits', raw: { n: '4', flights: '1 2 1000000000\n2 3 1000000000\n3 4 999999999' }, why: 'Only one route exists; halving either big flight saves 500000000, and the total 2499999999 does not fit in a 32-bit integer.' },
    { name: 'Smallest map', raw: { n: '2', flights: '1 2 5' }, why: 'One flight of 5 at half price, rounded down, costs 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const path = [1];
    for (let c = 2; c < n; c++) if (rand() < 0.5) path.push(c);
    path.push(n);
    const big = rand() < 0.2;
    const price = (): number => (big ? randInt(rand, 1, 1_000_000_000) : randInt(rand, 1, 20));
    const out: string[] = [];
    for (let k = 0; k + 1 < path.length; k++) out.push(`${S(path[k] ?? 1)} ${S(path[k + 1] ?? n)} ${S(price())}`);
    const extra = randInt(rand, 0, MAX_F - out.length);
    for (let k = 0; k < extra; k++) out.push(`${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))} ${S(price())}`);
    for (let k = out.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [out[k], out[j]] = [out[j] ?? '', out[k] ?? ''];
    }
    return { n: S(n), flights: out.join('\n') };
  },
});
