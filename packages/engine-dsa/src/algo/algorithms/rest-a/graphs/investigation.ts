import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Flight = [number, number, number];

interface In {
  readonly n: number;
  readonly flights: Flight[];
}

const header = solveNote(
  'returns the cheapest total price from city 1 to city n, how many routes cost exactly that (modulo 1000000007), and the fewest and most flights among those cheapest routes',
  'n and flights',
  'A plain function over an adjacency list keeps the four running answers side by side.',
  'Route planners that must report not just the best fare but how many ways reach it and how many legs they take.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

const fix = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  let dist: Array<number | null> = Array.from({ length: n + 1 }, () => null);
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  let settled: number[] = [];
  let frontier: string[] = [];
  let frontierLabel = 'heap entries as price@city, cheapest first';
  if (Array.isArray(v['dist'])) {
    dist = (v['dist'] as unknown[]).map(fix);
    current = typeof v['u'] === 'number' ? v['u'] : null;
    if (current !== null && typeof v['v'] === 'number') edge = [current, v['v']];
    if (Array.isArray(v['heap'])) frontier = (v['heap'] as unknown[]).map((e) => (Array.isArray(e) ? `${S(e[0])}@${S(e[1])}` : S(e)));
  } else {
    current = typeof v['u'] === 'number' ? v['u'] : null;
    if (Array.isArray(v['seen'])) settled = (v['seen'] as unknown[]).flatMap((x, k) => (x === true ? [k] : []));
    if (current !== null && typeof v['b'] === 'number' && v['a'] === current) edge = [current, v['b']];
    if (current !== null && typeof v['cost'] === 'number') dist[current] = v['cost'];
    const best = fix(v['best']);
    frontier = [`best ${best === null ? '∞' : S(best)}`, `routes ${S(v['count'] ?? 0)}`, `fewest ${S(fix(v['fewest']) ?? '∞')}`, `most ${S(v['most'] ?? 0)}`];
    frontierLabel = 'cheapest found so far (settled = cities on the current route)';
  }
  dist[0] = null;
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.flights.map(([u, w2, w]) => ({ u, v: w2, w })),
    directed: true,
    current,
    settled,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges: [],
  };
}

export const investigation = problem<In, number[]>({
  id: 'investigation',
  title: 'Investigation',
  source: restCredit(1161, 'Investigation', [
    tufPage('investigation', 'Investigation'),
    page('CSES 1202 (a similar task)', 'https://cses.fi/problemset/task/1202', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1161'],
  fields: [
    { name: 'n', label: 'Cities n', hint: 'A whole number from 1 to 6. Cities are numbered 1 to n; travel starts at 1 and ends at n.' },
    { name: 'flights', label: 'Flights', hint: 'One one-way flight per line as "u v price": cities from 1 to n and a price from 1 to 1000000000. 1 to 9 flights; city n must be reachable from city 1.', multiline: true },
  ],
  limits: '1–6 cities and 1–9 one-way flights with prices from 1 to 10⁹; city n must be reachable from city 1. (The original allows 10⁵ cities and 2 · 10⁵ flights; a small map keeps every route visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 6);
    if (!n.ok) return n;
    const fl = lines(raw['flights']);
    if (fl.length === 0) return err('flights', 'Enter at least one flight as "u v price".');
    if (fl.length > 9) return err('flights', `${S(fl.length)} flights is over the limit of 9.`);
    const flights: Flight[] = [];
    for (const [i, l] of fl.entries()) {
      const p = l.split(/[\s,]+/);
      if (p.length !== 3 || !p.every((x) => INT.test(x))) return err('flights', `Flight line ${S(i + 1)} ("${l}") should be "u v price", three whole numbers.`);
      const [u, v, w] = p.map(Number) as [number, number, number];
      if (u < 1 || u > n.input || v < 1 || v > n.input) return err('flights', `Flight line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (w < 1 || w > 1_000_000_000) return err('flights', `Flight line ${S(i + 1)}: the price must be from 1 to 1000000000.`);
      flights.push([u, v, w]);
    }
    const reach = new Set<number>([1]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const [u, v] of flights) if (reach.has(u) && !reach.has(v)) { reach.add(v); grew = true; }
    }
    if (!reach.has(n.input)) return err('flights', `City ${S(n.input)} cannot be reached from city 1 with these flights; the problem promises it can.`);
    return { ok: true, input: { n: n.input, flights } };
  },
  oracle({ n, flights }) {
    const dist: number[] = Array.from({ length: n + 1 }, (): number => Number.POSITIVE_INFINITY);
    dist[1] = 0;
    for (let round = 0; round < n; round++) {
      for (const [u, v, w] of flights) {
        const du = dist[u] ?? Number.POSITIVE_INFINITY;
        if (du + w < (dist[v] ?? Number.POSITIVE_INFINITY)) dist[v] = du + w;
      }
    }
    const memo = new Map<number, [number, number, number]>();
    const back = (x: number): [number, number, number] => {
      if (x === 1) return [1, 0, 0];
      const hit = memo.get(x);
      if (hit !== undefined) return hit;
      let ways = 0;
      let lo = Number.POSITIVE_INFINITY;
      let hi = Number.NEGATIVE_INFINITY;
      for (const [u, v, w] of flights) {
        if (v !== x || (dist[u] ?? Number.POSITIVE_INFINITY) + w !== dist[x]) continue;
        const [c, a, b] = back(u);
        ways = (ways + c) % 1_000_000_007;
        lo = Math.min(lo, a + 1);
        hi = Math.max(hi, b + 1);
      }
      const r: [number, number, number] = [ways, lo, hi];
      memo.set(x, r);
      return r;
    };
    const [ways, lo, hi] = back(n);
    return [dist[n] ?? 0, ways, lo, hi];
  },
  format: (o) => o.join(' '),
  pic: picture,
  brute: {
    name: 'Try every route that never repeats a city',
    idea: 'With positive prices a cheapest route never visits a city twice, so walk every simple route from city 1 with depth-first search. Each time city n is reached, compare its price with the best so far: cheaper resets the count and the flight range, equal adds one route and widens the range.',
    watch: ['best', 'count', 'fewest', 'most', 'seen', 'u', 'cost', 'used', 'a', 'b', 'w'],
    listing: `function solve({ n, flights }) {
  let best = Infinity;
  let count = 0;
  let fewest = Infinity;
  let most = 0;
  const seen = new Array(n + 1).fill(false);
  function walk(u, cost, used) {
    if (u === n) {
      if (cost < best) {
        best = cost;
        count = 1;
        fewest = used;
        most = used;
      } else if (cost === best) {
        count = count + 1;
        fewest = Math.min(fewest, used);
        most = Math.max(most, used);
      }
      return;
    }
    seen[u] = true;
    for (const [a, b, w] of flights) {
      if (a === u && !seen[b]) {
        walk(b, cost + w, used + 1);
      }
    }
    seen[u] = false;
  }
  walk(1, 0, 0);
  return [best, count % 1000000007, fewest, most];
}`,
    notes: [
      header,
      N(2, 'Starts the cheapest price found, best, at infinity.', 'Any real route will be cheaper than infinity and replace it.', 'Infinity compares larger than every number.', 'A huge constant such as 1e18 works too, but Infinity cannot be reached by accident.', 'Initialising a running minimum.'),
      N(3, 'Starts the number of cheapest routes at 0.', 'No route to city n has been found yet.', 'count grows by one for every route that ties the best price.', 'Counting modulo 1000000007 on the way would matter only for huge counts.', 'Counting how many ways reach an optimum.'),
      N(4, 'Starts the fewest flights among cheapest routes at infinity.', 'Any cheapest route found will use fewer flights than that.', 'A running minimum over the routes that tie best.', 'Starting at n would also work, since a simple route has fewer than n flights.', 'Tracking a secondary minimum among optimal answers.'),
      N(5, 'Starts the most flights among cheapest routes at 0.', 'Any cheapest route found will set it.', 'A running maximum over the routes that tie best.', 'Starting at -1 would make "not set" visible, but 0 is never wrong here.', 'Tracking a secondary maximum among optimal answers.'),
      N(6, 'Marks every city as not on the current route.', 'A route must not visit a city twice, or the search would loop forever.', 'seen has n + 1 slots so city numbers are indices; slot 0 is unused.', 'A Set of cities on the route works the same.', 'Visited marks for depth-first search over simple paths.'),
      N(7, 'Enters a walk that has reached city u, paying cost over used flights so far.', 'Each call extends the current route by trying every flight out of u.', 'The three arguments describe the route so far.', 'An explicit stack of (city, cost, used) would avoid recursion.', 'Enumerating all simple paths with recursion.'),
      N(8, 'Checks whether this route has reached city n.', 'A route ends at n; its price and length can now be judged.', 'Compares u with the destination.', 'Continuing past n could only make the route dearer, so stopping is safe.', 'The goal test of a path search.'),
      N(9, 'Checks whether this route is cheaper than the best so far.', 'A strictly cheaper route makes every earlier cheapest route obsolete.', 'Compares cost with best.', 'Collecting all route prices and picking afterwards would store far more.', 'Updating a running minimum with ties.'),
      N(10, 'Records the new cheapest price.', 'This route beats every route found before it.', 'best becomes cost.', 'Nothing simpler stores the new minimum.', 'Updating a running minimum with ties.'),
      N(11, 'Restarts the route count at 1.', 'Only this route has the new cheapest price so far.', 'Earlier counted routes cost more, so they no longer count.', 'Forgetting this reset is the usual bug.', 'Counting optimal answers.'),
      N(12, 'Restarts the fewest-flights answer at this route\'s length.', 'It is the only cheapest route so far.', 'fewest becomes used.', 'Keeping the old value would mix in dearer routes.', 'Secondary minimum among optimal answers.'),
      N(13, 'Restarts the most-flights answer at this route\'s length.', 'It is the only cheapest route so far.', 'most becomes used.', 'Keeping the old value would mix in dearer routes.', 'Secondary maximum among optimal answers.'),
      N(14, 'Takes the branch for a route that ties the cheapest price.', 'Another way to pay exactly best has been found.', 'Reached only when cost equals best.', 'Without the tie case only the first cheapest route would be counted.', 'Counting ties of an optimum.'),
      N(15, 'Counts this route as one more cheapest route.', 'Every distinct cheapest route counts once.', 'count grows by one.', 'Counting modulo 1000000007 here would keep huge counts small.', 'Counting ties of an optimum.'),
      N(16, 'Keeps the smaller of the two flight counts.', 'The answer wants the fewest flights over all cheapest routes.', 'Math.min of the old value and this route\'s length.', 'An if statement would say the same.', 'Secondary minimum among optimal answers.'),
      N(17, 'Keeps the larger of the two flight counts.', 'The answer wants the most flights over all cheapest routes.', 'Math.max of the old value and this route\'s length.', 'An if statement would say the same.', 'Secondary maximum among optimal answers.'),
      N(19, 'Ends this walk at city n.', 'A route that reached n is complete; going on cannot give a cheaper route to n.', 'Returns to the caller, which tries its next flight.', 'Letting the walk continue would only waste time.', 'Stopping a path search at the goal.'),
      N(21, 'Marks city u as on the current route.', 'The walks that continue from here must not come back to u.', 'seen[u] becomes true.', 'Passing a copy of the route would cost a copy per call.', 'Visited marks for simple paths.'),
      N(22, 'Takes each flight a → b with price w.', 'The flights leaving u extend the route.', 'Destructuring splits a flight into its parts; flights not leaving u are skipped below.', 'An adjacency list would visit only u\'s flights, which is faster.', 'Expanding a node in a path search.'),
      N(23, 'Checks that the flight leaves u and lands on a city not yet on the route.', 'Only flights from u continue this route, and revisiting a city can never be cheaper.', 'Compares a with u and reads the visited mark of b.', 'Allowing repeats would loop forever on a cycle.', 'Expanding a node in a path search.'),
      N(24, 'Walks on to city b, paying w for one more flight.', 'Every extension of the route has to be tried.', 'The recursive call carries the new price and flight count.', 'An explicit stack would avoid deep recursion on big maps.', 'Depth-first enumeration of paths.'),
      N(27, 'Takes city u off the current route.', 'Other routes may still pass through u in a different order.', 'seen[u] becomes false again: backtracking.', 'Forgetting this would hide every later route through u.', 'Backtracking after exploring a node.'),
      N(29, 'Starts the search at city 1 with price 0 and no flights.', 'Every route begins at city 1.', 'The first call of the recursion.', 'Starting at n and walking flights backwards gives the same routes.', 'Launching a depth-first search.'),
      N(30, 'Returns the four answers.', 'All simple routes have been tried, so the best price, its count and the flight range are final.', 'The count is reduced modulo 1000000007 as the task asks.', 'Printing them one by one would show the same values.', 'Reporting several facts about the optimum.'),
    ],
    complexity: { time: 'O(n! · m)', space: 'O(n)', reason: 'There can be up to about n! simple routes and each step scans all m flights; the recursion and the marks hold O(n) at a time.' },
  },
  optimal: {
    name: 'Dijkstra that also counts and measures',
    idea: 'Run Dijkstra from city 1 with a binary heap. Beside each city\'s cheapest price keep the number of cheapest routes and the fewest and most flights on them. A strictly cheaper arrival copies these from the city it came from (plus one flight); an equal arrival adds the count and widens the range. With positive prices a city\'s figures are final before it leaves the heap.',
    watch: ['dist', 'ways', 'fewest', 'most', 'heap', 'top', 'last', 'i', 'c', 'd', 'u', 'v', 'w', 'nd', 'j', 'p'],
    listing: `function solve({ n, flights }) {
  const MOD = 1000000007;
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [a, b, price] of flights) {
    adj[a].push([b, price]);
  }
  const dist = new Array(n + 1).fill(Infinity);
  const ways = new Array(n + 1).fill(0);
  const fewest = new Array(n + 1).fill(0);
  const most = new Array(n + 1).fill(0);
  dist[1] = 0;
  ways[1] = 1;
  const heap = [[0, 1]];
  while (heap.length > 0) {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let c = 2 * i + 1;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) {
          c = c + 1;
        }
        if (heap[i][0] <= heap[c][0]) {
          break;
        }
        [heap[i], heap[c]] = [heap[c], heap[i]];
        i = c;
      }
    }
    const [d, u] = top;
    if (d > dist[u]) {
      continue;
    }
    for (const [v, w] of adj[u]) {
      const nd = d + w;
      if (nd < dist[v]) {
        dist[v] = nd;
        ways[v] = ways[u];
        fewest[v] = fewest[u] + 1;
        most[v] = most[u] + 1;
        heap.push([nd, v]);
        let j = heap.length - 1;
        while (j > 0 && heap[(j - 1) >> 1][0] > heap[j][0]) {
          const p = (j - 1) >> 1;
          [heap[p], heap[j]] = [heap[j], heap[p]];
          j = p;
        }
      } else if (nd === dist[v]) {
        ways[v] = (ways[v] + ways[u]) % MOD;
        fewest[v] = Math.min(fewest[v], fewest[u] + 1);
        most[v] = Math.max(most[v], most[u] + 1);
      }
    }
  }
  return [dist[n], ways[n], fewest[n], most[n]];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1000000007 for the route count.', 'On a big map the number of cheapest routes can be astronomically large.', 'A named constant used every time counts are added.', 'Writing the literal inline works but is easy to mistype.', 'Counting problems that ask for an answer modulo a prime.'),
      N(3, 'Makes an empty list of outgoing flights for every city.', 'Dijkstra needs the flights leaving one city at a time, not the whole list.', 'n + 1 empty arrays so city numbers are indices.', 'Scanning all flights per city, as the brute force does, costs m per city.', 'Building an adjacency list.'),
      N(4, 'Takes each flight a → b with its price.', 'Each flight belongs in the list of the city it leaves.', 'Destructuring splits the flight into its parts.', 'Sorting flights by start city would group them too, at extra cost.', 'Building an adjacency list.'),
      N(5, 'Adds b and the price to the list of city a.', 'Flights are one-way, so only a gets this entry.', 'push appends the pair [b, price].', 'An undirected graph would add the mirrored entry as well.', 'Building a directed adjacency list.'),
      N(7, 'Sets every city\'s cheapest price, dist, to infinity.', 'Infinity means "not reached yet"; any real price is smaller.', 'n + 1 slots, slot 0 unused.', 'A large sentinel works if it is far above any real sum.', 'Initialising Dijkstra.'),
      N(8, 'Sets every city\'s count of cheapest routes, ways, to 0.', 'No routes are known until the city is reached.', 'An array of zeros beside dist.', 'Storing counts in a map would need lookups with defaults.', 'Counting shortest paths alongside Dijkstra.'),
      N(9, 'Prepares fewest, the fewest flights on a cheapest route to each city.', 'It is filled in when a city is first reached.', 'An array beside dist; the starting 0 is overwritten on the first arrival.', 'Starting at Infinity would make "unset" explicit; it is never read before being set.', 'Tracking path length alongside Dijkstra.'),
      N(10, 'Prepares most, the most flights on a cheapest route to each city.', 'It is filled in when a city is first reached.', 'An array beside dist, overwritten on the first arrival.', 'Starting at -1 would make "unset" explicit.', 'Tracking path length alongside Dijkstra.'),
      N(11, 'Sets the price of city 1 to 0.', 'The trip starts there, so getting there costs nothing.', 'A plain assignment.', 'Forgetting it leaves every price infinite.', 'The source of Dijkstra.'),
      N(12, 'Records exactly one route to city 1: the empty one.', 'Every count builds on this 1; it also covers n = 1.', 'ways[1] becomes 1; fewest[1] and most[1] stay 0 flights.', 'Starting the count at 0 would make every count 0.', 'Base case of path counting.'),
      N(13, 'Starts the heap with city 1 at price 0.', 'The heap hands out the city with the smallest known price next.', 'Each entry is [price, city]; heap[0] is always the cheapest.', 'Scanning all cities for the minimum costs n per pick, O(n²) overall.', 'Priority queue for Dijkstra.'),
      N(14, 'Repeats while some city is waiting in the heap.', 'Cities are settled in order of their cheapest price.', 'Stops when the heap is empty.', 'Stopping as soon as city n leaves the heap also works, since its figures are final then.', 'The main loop of Dijkstra.'),
      N(15, 'Takes the cheapest entry, the heap\'s root.', 'Dijkstra always settles the cheapest waiting city next.', 'heap[0] is the smallest by the heap rule.', 'A library priority queue would do the same in one call.', 'Popping from a binary heap.'),
      N(16, 'Removes the last entry from the array.', 'It will be moved into the root\'s place to keep the array compact.', 'pop shortens the array by one and returns the removed entry.', 'Removing the root with shift would shift every element, O(size).', 'Popping from a binary heap.'),
      N(17, 'Checks whether any entries are left to rearrange.', 'If the heap held only the root, nothing remains to fix.', 'Tests the length after the pop.', 'Skipping this check would put the popped entry back.', 'Popping from a binary heap.'),
      N(18, 'Moves the last entry into the root\'s place.', 'The root left a hole; the last entry fills it and then sinks down.', 'A plain assignment to heap[0].', 'Rebuilding the whole heap would cost O(size).', 'Sift-down in a binary heap.'),
      N(19, 'Starts sinking from the root, position i = 0.', 'The moved entry may be dearer than its children.', 'i tracks where the moved entry currently sits.', 'A recursive sift-down works the same.', 'Sift-down in a binary heap.'),
      N(20, 'Keeps going while position i has at least a left child.', 'An entry without children cannot sink further.', 'The left child of i sits at 2i + 1.', 'Checking both children each time would need extra bounds tests.', 'Sift-down in a binary heap.'),
      N(21, 'Picks the left child as the one to compare with.', 'The entry must swap with its cheaper child, if any.', 'c is the index of the chosen child.', 'Comparing both children inline would make one long line.', 'Sift-down in a binary heap.'),
      N(22, 'Checks whether a right child exists and is cheaper.', 'Swapping with the dearer child would break the heap rule.', 'The right child sits at c + 1; the bound test comes first.', 'Without it the heap could hand out a city out of order.', 'Sift-down in a binary heap.'),
      N(23, 'Chooses the right child instead.', 'It is the cheaper of the two children.', 'c moves one place right.', 'Nothing simpler records the choice.', 'Sift-down in a binary heap.'),
      N(25, 'Checks whether the entry is already no dearer than its cheaper child.', 'Then the heap rule holds again and sinking can stop.', 'Compares prices, the first value of each entry.', 'Continuing would only swap equal or larger entries for nothing.', 'Sift-down in a binary heap.'),
      N(26, 'Stops sinking the moved entry.', 'The entry is in a valid place.', 'break leaves the sift-down loop.', 'A flag in the loop condition would do the same.', 'Sift-down in a binary heap.'),
      N(28, 'Swaps the entry with its cheaper child.', 'The cheaper child must sit above the dearer entry.', 'Array destructuring swaps the two slots without a temporary.', 'A temporary variable works the same.', 'Sift-down in a binary heap.'),
      N(29, 'Follows the entry down to the child\'s position.', 'The entry may need to sink further.', 'i becomes c, the index of that child.', 'Nothing simpler tracks the moving entry.', 'Sift-down in a binary heap.'),
      N(32, 'Splits the popped entry into its price d and city u.', 'The price is checked next and the city is expanded after.', 'Destructuring the [price, city] pair.', 'Reading top[0] and top[1] each time would be less clear.', 'Unpacking a heap entry.'),
      N(33, 'Checks whether this entry is out of date.', 'A city can be pushed again when a cheaper price is found; the old entry must be ignored.', 'A stored price above dist[u] means a better one was already handled.', 'A decrease-key heap avoids stale entries but is harder to write.', 'Lazy deletion in Dijkstra.'),
      N(34, 'Skips the stale entry.', 'Its city was already settled at a cheaper price.', 'continue goes back to the top of the main loop.', 'Processing it again would double-count routes.', 'Lazy deletion in Dijkstra.'),
      N(36, 'Takes each flight from u to v with price w.', 'Every flight leaving the settled city may improve its target.', 'Destructuring the [city, price] pairs in u\'s list.', 'Scanning all flights would cost m per settled city.', 'Relaxing edges in Dijkstra.'),
      N(37, 'Computes the price of reaching v through u.', 'It is u\'s cheapest price plus this flight.', 'nd is d + w; prices are summed in 64-bit-safe numbers here.', 'In Java or C++ this must be a long: prices up to 10⁹ add up past 32 bits.', 'Relaxing edges in Dijkstra.'),
      N(38, 'Checks whether this is a strictly cheaper way to v.', 'Then every route counted for v so far is dearer and must be forgotten.', 'Compares with v\'s best price so far.', 'Mixing this with the tie case would count dearer routes.', 'Relaxation with path counting.'),
      N(39, 'Records the cheaper price for v.', 'A better route to v has been found.', 'dist[v] becomes nd.', 'Keeping a parent too would let one route be printed.', 'Relaxation with path counting.'),
      N(40, 'Gives v exactly as many cheapest routes as u has.', 'Each cheapest route to u, plus this flight, is a cheapest route to v so far.', 'Copies the count instead of adding.', 'Adding here would keep counts of dearer routes.', 'Counting shortest paths.'),
      N(41, 'Gives v the fewest flights of u plus one.', 'The routes to v now are exactly u\'s routes plus this flight.', 'One more than u\'s minimum.', 'Taking a min with the old value would mix in dearer routes.', 'Shortest path with fewest edges.'),
      N(42, 'Gives v the most flights of u plus one.', 'Same reason: v\'s routes are u\'s routes plus one flight.', 'One more than u\'s maximum.', 'Taking a max with the old value would mix in dearer routes.', 'Shortest path with most edges.'),
      N(43, 'Pushes v with its new price onto the heap.', 'v must be settled later in price order.', 'push appends at the end; sift-up follows.', 'Any older entry for v stays and is skipped as stale later.', 'Pushing to a binary heap.'),
      N(44, 'Starts the sift-up at the new entry\'s position.', 'The new entry may be cheaper than its parent.', 'j is the last index of the array.', 'A recursive sift-up works the same.', 'Sift-up in a binary heap.'),
      N(45, 'Keeps going while the entry is cheaper than its parent.', 'The heap rule says a parent is never dearer than its child.', 'The parent of j sits at (j - 1) >> 1; j > 0 stops at the root.', 'Comparing in the loop body with a break would also work.', 'Sift-up in a binary heap.'),
      N(46, 'Finds the parent\'s position p.', 'The entry will swap with it.', 'Shifting right by one halves (j - 1), rounding down.', 'Math.floor((j - 1) / 2) gives the same.', 'Sift-up in a binary heap.'),
      N(47, 'Swaps the entry with its parent.', 'The cheaper entry must sit above.', 'Array destructuring swaps the two slots.', 'A temporary variable works the same.', 'Sift-up in a binary heap.'),
      N(48, 'Follows the entry up to the parent\'s position.', 'It may need to rise further.', 'j becomes p, the index of the parent.', 'Nothing simpler tracks the moving entry.', 'Sift-up in a binary heap.'),
      N(50, 'Takes the branch for an arrival at v that ties its cheapest price.', 'Another set of cheapest routes reaches v, through u.', 'Reached only when nd equals dist[v].', 'Ignoring ties would count only the first way found.', 'Counting shortest paths.'),
      N(51, 'Adds u\'s routes to v\'s count, modulo 1000000007.', 'Each cheapest route to u plus this flight is one more cheapest route to v.', 'A sum reduced by the modulus to keep it small.', 'Reducing only at the end would overflow fixed-width integers on big maps.', 'Counting shortest paths modulo a prime.'),
      N(52, 'Keeps the smaller flight count for v.', 'The fewest flights over all of v\'s cheapest routes is wanted.', 'Math.min with u\'s minimum plus one.', 'An if statement says the same.', 'Shortest path with fewest edges.'),
      N(53, 'Keeps the larger flight count for v.', 'The most flights over all of v\'s cheapest routes is wanted.', 'Math.max with u\'s maximum plus one.', 'An if statement says the same.', 'Shortest path with most edges.'),
      N(57, 'Returns city n\'s price, route count, fewest and most flights.', 'All cities are settled, so city n\'s figures are final.', 'Four values read from the arrays at index n.', 'Returning an object with names would read better outside a judge.', 'Reporting several facts about shortest paths.'),
    ],
    complexity: { time: 'O((n + m) log m)', space: 'O(n + m)', reason: 'Every flight can push one heap entry, and each push or pop costs O(log m); the adjacency list, the four arrays and the heap hold O(n + m) values.' },
  },
  teaching: {
    statement: 'There are n cities and a list of one-way flights, each with a price. Travel from city 1 to city n (it is always possible). Report four numbers: the lowest total price, how many different routes cost exactly that (modulo 1000000007), and the fewest and the most flights used by any of those cheapest routes. Two routes differ if they use a different sequence of flights.',
    inputFormat: 'n: the number of cities. flights: one flight per line as "u v price", a one-way flight from u to v.',
    outputFormat: 'Four numbers separated by spaces: cheapest price, number of cheapest routes mod 1000000007, fewest flights, most flights.',
    intuition: 'Dijkstra already finds the cheapest price to every city in price order. When a cheapest arrival at v comes through u, everything about v\'s cheapest routes comes from u\'s: the count adds up, the flight counts are u\'s plus one. So carry three extra numbers per city and update them in the same relaxation step.',
    bruteForce: 'Enumerate every simple route from 1 to n by depth-first search and keep the best price, the number of ties and the shortest and longest tie. Exponential: up to about n! routes.',
    optimal: 'Dijkstra with a heap, keeping ways, fewest and most per city: strictly cheaper arrivals copy from u (+1 flight), equal arrivals add the count and take min / max. O((n + m) log m).',
    edgeCases: ['n = 1: the trip is already over, so the answer is 0 1 0 0.', 'Parallel flights between the same two cities with the same price count as different routes.', 'A cheapest route with more flights than another cheapest route: fewest and most differ.', 'Prices near 10⁹: totals exceed 32-bit integers, so use 64-bit sums.', 'A single flight from 1 to n.'],
    mistakes: ['Adding to the count on a strictly cheaper arrival instead of replacing it, which keeps dearer routes in the count.', 'Updating fewest / most from all routes instead of only the cheapest ones.', 'Processing a stale heap entry a second time, which adds the same routes again.', 'Storing the total price in a 32-bit integer.'],
    hints: ['If every cheapest route to v arrives through some u, how does v\'s route count relate to u\'s?', 'Why is it safe to finalise a city\'s count when it leaves the heap?', 'What should happen to v\'s count when a strictly cheaper price is found?'],
    interview: 'Present it as Dijkstra plus DP on the shortest-path DAG. Explain why positive prices make a city\'s figures final when it is popped, mention the stale-entry skip, the modulus on counts only, and 64-bit prices.',
  },
  examples: [
    { name: 'Two tied routes of different lengths', raw: { n: '4', flights: '1 2 3\n2 4 4\n1 4 7\n1 3 2\n3 4 6' }, why: 'Routes 1→2→4 and 1→4 both cost 7 (1→3→4 costs 8): 2 cheapest routes using 1 and 2 flights.' },
    { name: 'Parallel flights and a cheaper detour', raw: { n: '3', flights: '1 2 5\n1 2 5\n2 3 1\n1 3 9\n3 1 1' }, why: 'The two equal flights 1→2 make two routes of price 6; the direct flight (9) is dearer and is replaced when the detour is found.' },
    { name: 'Many flights out of city 1', raw: { n: '5', flights: '1 2 2\n1 3 4\n1 4 1\n1 5 3' }, why: 'Four entries wait in the heap at once, so removing the cheapest makes the moved entry sink past its cheaper right child; the single direct flight to 5 costs 3.' },
    { name: 'Already there', raw: { n: '1', flights: '1 1 4' }, why: 'With one city the empty route costs 0 and is the only one: 0 1 0 0.' },
    { name: 'Prices past 32 bits', raw: { n: '3', flights: '1 2 1000000000\n2 3 1000000000\n1 3 999999999\n3 2 5' }, why: 'The direct flight (999999999) beats the two-flight route (2 · 10⁹), and that two-flight route already sums past a 32-bit integer.' },
  ],
  generate(rand) {
    for (;;) {
      const n = randInt(rand, 1, 5);
      const m = randInt(rand, 1, n <= 3 ? 6 : 8);
      const big = rand() < 0.15;
      const flights = Array.from({ length: m }, (): string => `${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))} ${S(big ? randInt(rand, 1, 1_000_000_000) : randInt(rand, 1, 4))}`);
      if (n > 1 && rand() < 0.5) flights[0] = `1 ${S(n)} ${S(randInt(rand, 1, 8))}`;
      const reach = new Set<number>([1]);
      for (let k = 0; k < n; k++) {
        for (const f of flights) {
          const [u, v] = f.split(' ').map(Number) as [number, number];
          if (reach.has(u)) reach.add(v);
        }
      }
      if (reach.has(n)) return { n: S(n), flights: flights.join('\n') };
    }
  },
});
