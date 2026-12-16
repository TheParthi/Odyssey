import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface Highway {
  readonly u: number;
  readonly v: number;
  readonly w: number;
}

interface In {
  readonly n: number;
  readonly highways: Array<[number, number, number]>;
  readonly discounts: number;
}

const MAX_N = 6;
const MAX_EDGES = 8;
const MAX_TOLL = 20;
const MAX_DISCOUNTS = 3;

const header = solveNote(
  'returns the cheapest total toll from city 0 to city n - 1 when up to `discounts` highways may be paid at half price, or -1 if city n - 1 cannot be reached',
  'n (cities 0 to n - 1), highways (each [a, b, toll], usable both ways) and discounts (how many half-price tickets you hold)',
  'A plain function holds the road lists and costs; nothing here needs a class.',
  'Trip planning with a limited number of coupons, vouchers or free passes to spend along the way.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The road map with tolls; settled cities are the ones on the current path (brute) or already reached (Dijkstra). */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as unknown[]) : null;
  const best = Array.from({ length: input.n }, (_, k) => {
    const row = dist?.[k];
    if (!Array.isArray(row)) return null;
    const finite = row.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
    return finite.length === 0 ? null : Math.min(...finite);
  });
  const seen = Array.isArray(v['seen']) ? (v['seen'] as unknown[]) : [];
  const city = num(v['city']);
  const next = num(v['next']);
  const pq = Array.isArray(v['pq']) ? (v['pq'] as unknown[]) : null;
  const tolls = Array.isArray(v['tolls']) ? (v['tolls'] as unknown[]) : [];
  return {
    kind: 'graph',
    n: input.n,
    edges: input.highways.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: false,
    current: city,
    settled: dist === null ? seen.flatMap((s, k) => (s === true ? [k] : [])) : best.flatMap((d, k) => (d === null ? [] : [k])),
    frontier: pq === null ? tolls.map((t) => `toll ${S(t)}`) : pq.map((p) => (Array.isArray(p) ? `city ${S(p[1])}, ${S(p[2])} used, cost ${S(p[0])}` : S(p))),
    frontierLabel: pq === null ? 'tolls on the path so far' : 'waiting (cost, city, discounts used)',
    dist: best,
    edge: city !== null && next !== null ? [city, next] : null,
    treeEdges: [],
  };
}

export const minimumCostToReachCityWithDiscounts = problem<In, number>({
  id: 'minimum-cost-to-reach-city-with-discounts',
  title: 'Minimum Cost to Reach City With Discounts',
  source: restCredit(611, 'Minimum Cost to Reach City With Discounts', [
    tufPage('minimum-cost-to-reach-city-with-discounts', 'Minimum Cost to Reach City With Discounts'),
    doocs(2093, 'Minimum Cost to Reach City With Discounts'),
    leetcode('minimum-cost-to-reach-city-with-discounts', 2093, 'Minimum Cost to Reach City With Discounts'),
  ]),
  family: 'graph',
  catalogueIds: ['t0611'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 2 to ${S(MAX_N)}. Cities are numbered 0 to n - 1; you start at 0 and want to reach n - 1.` },
    { name: 'highways', label: 'Highways', hint: `One per line: "city city toll", toll 0 to ${S(MAX_TOLL)}. Highways go both ways. 1 to ${S(MAX_EDGES)} of them, no repeats.`, multiline: true },
    { name: 'discounts', label: 'Discounts', hint: `A whole number from 0 to ${S(MAX_DISCOUNTS)}: how many highways you may pay at half price (rounded down).` },
  ],
  limits: `2–${S(MAX_N)} cities, 1–${S(MAX_EDGES)} highways with tolls 0–${S(MAX_TOLL)}, 0–${S(MAX_DISCOUNTS)} discounts. (The original allows 1000 cities, 1000 highways, tolls up to 100,000 and 500 discounts; this size keeps the path search short enough to watch.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const edges = edgeList(raw['highways'], 'highways', n.input, { weighted: true, maxEdges: MAX_EDGES, maxW: MAX_TOLL });
    if (!edges.ok) return edges;
    if (edges.input.length === 0) return err('highways', 'Enter at least one highway, like "0 1 5".');
    const seen = new Set<string>();
    for (const [i, e] of edges.input.entries()) {
      if (e.u === e.v) return err('highways', `Line ${S(i + 1)} joins city ${S(e.u)} to itself; a highway links two different cities.`);
      const key = `${S(Math.min(e.u, e.v))}-${S(Math.max(e.u, e.v))}`;
      if (seen.has(key)) return err('highways', `Line ${S(i + 1)} repeats the highway between ${S(e.u)} and ${S(e.v)}; each pair may appear once.`);
      seen.add(key);
    }
    const discounts = intValue(raw['discounts'], 'discounts', 0, MAX_DISCOUNTS);
    if (!discounts.ok) return discounts;
    return { ok: true, input: { n: n.input, highways: edges.input.map((e: Highway) => [e.u, e.v, e.w] as [number, number, number]), discounts: discounts.input } };
  },
  oracle({ n, highways, discounts }) {
    const D = Array.from({ length: n }, () => new Array<number>(discounts + 1).fill(Number.POSITIVE_INFINITY));
    (D[0] as number[])[0] = 0;
    for (let round = 0; round < n * (discounts + 1); round++) {
      for (const [a, b, t] of highways) {
        for (const [x, y] of [[a, b], [b, a]] as const) {
          for (let k = 0; k <= discounts; k++) {
            const from = (D[x] as number[])[k] as number;
            const to = D[y] as number[];
            if (from + t < (to[k] as number)) to[k] = from + t;
            if (k < discounts && from + Math.floor(t / 2) < (to[k + 1] as number)) to[k + 1] = from + Math.floor(t / 2);
          }
        }
      }
    }
    const end = Math.min(...(D[n - 1] as number[]));
    return Number.isFinite(end) ? end : -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every simple route, discount its dearest tolls',
    idea: 'Walk every route from city 0 to city n - 1 that never repeats a city. For one route the best use of the discounts is on its most expensive tolls, so sort the route\'s tolls from high to low, halve the first few, and keep the cheapest route total.',
    watch: ['toll', 'adj', 'seen', 'city', 'next', 'tolls', 'cost', 'best'],
    listing: `function solve({ n, highways, discounts }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b, toll] of highways) {
    adj[a].push([b, toll]);
    adj[b].push([a, toll]);
  }
  const seen = new Array(n).fill(false);
  const tolls = [];
  let best = -1;
  let cost = 0;
  function walk(city) {
    if (city === n - 1) {
      cost = tolls.slice().sort((x, y) => y - x).reduce((sum, t, i) => sum + (i < discounts ? Math.floor(t / 2) : t), 0);
      if (best === -1 || cost < best) {
        best = cost;
      }
      return;
    }
    seen[city] = true;
    for (const [next, toll] of adj[city]) {
      if (!seen[next]) {
        tolls.push(toll);
        walk(next);
        tolls.pop();
      }
    }
    seen[city] = false;
  }
  walk(0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates one empty road list per city, adj[0] to adj[n - 1].', 'The walk needs to ask "which highways leave this city?" quickly.', 'Array.from with a function makes n separate arrays, never one shared array.', 'An n × n matrix of tolls would also work but wastes space on missing roads.', 'Turning an edge list into something you can walk: the first step of most graph problems.'),
      N(3, 'Walks the highways in the order they were typed.', 'Every highway must be written into the lists of both its cities.', 'Destructuring names the two cities a and b and the toll of each entry.', 'Keeping the typed order makes the order of the search predictable.', 'Loading a road or network map from a list of links.'),
      N(4, 'Records that from a you can drive to b for this toll.', 'The walk reads a\'s list to find where it can go next and what it costs.', 'push appends the pair [b, toll] to a\'s list.', 'Storing only b would lose the toll, which the cost needs.', 'Building weighted adjacency lists.'),
      N(5, 'Records the same highway from b back to a.', 'Highways can be driven both ways, so b needs the road too.', 'The mirror of the line above with the cities swapped.', 'A one-way road map would leave this line out.', 'Any two-way weighted link: roads, cables, flights both ways.'),
      N(7, 'Marks every city as not on the current route.', 'A route that repeats a city is never cheaper, so the walk refuses to revisit one.', 'new Array(n).fill(false) gives one flag per city.', 'A Set of visited cities works too; an array indexed by city is simpler here.', 'Backtracking searches that must not loop forever.'),
      N(8, 'Starts the list of tolls paid on the current route, empty.', 'When the walk reaches the last city it needs every toll of this route to price it.', 'An array used as a stack: push going forward, pop when backing out.', 'Passing a new array to each call would copy the route at every step.', 'Backtracking that builds a path and undoes it.'),
      N(9, 'Starts best at -1, meaning "no route found yet".', 'If the last city is never reached, -1 is the answer the problem asks for.', 'The first real route replaces it because of the best === -1 test.', 'Infinity would also work but would need turning into -1 at the end.', 'A running minimum with a "nothing yet" marker.'),
      N(10, 'Prepares cost, the price of the route just completed.', 'Declaring it once outside the walk keeps it visible in every step.', 'A plain number set each time a route ends.', 'A const inside the walk would vanish between routes.', 'Scratch values shared by a recursive search.'),
      N(11, 'Defines walk, which tries every way to continue from city.', 'Recursion is the simplest way to try each next city and then undo the choice.', 'Each call extends the current route by one city; returning removes it again.', 'An explicit stack of (city, next index) would avoid recursion but hide the idea.', 'Depth-first search over all simple paths.'),
      N(12, 'Checks whether the route has reached the last city.', 'Reaching n - 1 finishes a route, which can now be priced.', 'A single comparison with the target number.', 'Continuing past the target can never make the trip cheaper.', 'The stopping rule of a path search.'),
      N(13, 'Prices this route with the discounts spent on its dearest tolls.', 'Halving a bigger toll saves more, so the discounts belong on the largest tolls.', 'Sort a copy high to low, then add each toll, halved (rounded down) for the first `discounts` of them.', 'Trying every choice of which tolls to discount gives the same answer with far more work.', 'Spending a limited number of coupons where they save the most.'),
      N(14, 'Checks whether this route beats the best so far.', 'Only a cheaper route should replace the answer.', 'best === -1 accepts the very first route; otherwise cost must be smaller.', 'Math.min would not handle the -1 marker correctly.', 'Keeping a running minimum.'),
      N(15, 'Records this route\'s cost as the new best.', 'It is the cheapest finished route seen so far.', 'A plain assignment.', 'Storing the route itself as well would let you print it.', 'Updating a running minimum.'),
      N(17, 'Stops this branch of the walk.', 'The route is complete; going further from the target is useless.', 'A bare return goes back to the caller, which then undoes its last step.', 'Not returning would wander away from the target and count longer routes.', 'Leaving a recursive call once a goal is reached.'),
      N(19, 'Marks city as part of the current route.', 'The walk must not come back to a city already on this route.', 'Sets the city\'s flag to true.', 'Marking after the loop would let the walk step straight back.', 'Entering a node in a backtracking search.'),
      N(20, 'Looks at each highway leaving city.', 'Every highway is a possible next step of the route.', 'for...of over the city\'s list gives next (the city reached) and toll.', 'Sorting the roads first would not change the result, only the search order.', 'Branching in a depth-first search.'),
      N(21, 'Skips cities already on the route.', 'Revisiting a city only adds tolls and could loop forever.', 'Reads the flag of the next city.', 'Allowing repeats would need another rule to stop.', 'Keeping a path simple in a search.'),
      N(22, 'Adds this highway\'s toll to the route.', 'The route now includes this highway, so its toll will be paid.', 'push puts the toll at the end of the list.', 'Adding to a running sum would lose which tolls are biggest.', 'Extending a path before recursing.'),
      N(23, 'Continues the route from the next city.', 'All routes that start with the route so far plus this highway are tried inside this call.', 'A recursive call to walk; it returns once all of them are tried.', 'A loop with a manual stack would do the same work less readably.', 'The recursive step of a depth-first search.'),
      N(24, 'Removes the toll again after coming back.', 'The next highway tried from this city must not carry this toll.', 'pop removes the last toll, the one just pushed.', 'Copying the list for each call would avoid undoing, at extra cost.', 'Undoing a choice in backtracking.'),
      N(27, 'Takes city off the current route.', 'Other routes may still pass through this city in a different way.', 'Resets its flag to false before returning.', 'Leaving it true would wrongly block later routes.', 'Leaving a node in a backtracking search.'),
      N(29, 'Starts the walk at city 0 with an empty route.', 'Every trip begins at city 0.', 'One call; it explores every simple route before returning.', 'Starting from n - 1 and walking backwards gives the same costs.', 'Launching a recursive search.'),
      N(30, 'Returns the cheapest route cost, or -1 if no route reached the end.', 'Every simple route has been priced.', 'best is still -1 when the last city cannot be reached.', 'Returning the route would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(P · L log L)', space: 'O(n + m)', reason: 'P is the number of simple routes (exponential in the worst case) and each costs a sort of its L ≤ n - 1 tolls; the road lists take O(n + m) and the route stack O(n).' },
  },
  optimal: {
    name: 'Dijkstra on (city, discounts used)',
    idea: 'Treat "standing in a city having used k discounts" as its own place. From each place a highway leads to the next city either at full toll (same k) or at half toll (k + 1). All tolls are non-negative, so Dijkstra on these places finds the cheapest way to the last city.',
    watch: ['toll', 'adj', 'dist', 'pq', 'd', 'city', 'used', 'next'],
    listing: `function solve({ n, highways, discounts }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b, toll] of highways) {
    adj[a].push([b, toll]);
    adj[b].push([a, toll]);
  }
  const dist = Array.from({ length: n }, () => new Array(discounts + 1).fill(Infinity));
  dist[0][0] = 0;
  const pq = [[0, 0, 0]];
  let d = 0;
  let city = 0;
  let used = 0;
  while (pq.length > 0) {
    pq.sort((x, y) => x[0] - y[0]);
    [d, city, used] = pq.shift();
    if (city === n - 1) {
      return d;
    }
    if (d > dist[city][used]) {
      continue;
    }
    for (const [next, toll] of adj[city]) {
      if (d + toll < dist[next][used]) {
        dist[next][used] = d + toll;
        pq.push([d + toll, next, used]);
      }
      if (used < discounts && d + Math.floor(toll / 2) < dist[next][used + 1]) {
        dist[next][used + 1] = d + Math.floor(toll / 2);
        pq.push([d + Math.floor(toll / 2), next, used + 1]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Creates one empty road list per city, adj[0] to adj[n - 1].', 'Dijkstra repeatedly asks "which highways leave this city?".', 'Array.from with a function makes n separate arrays.', 'A toll matrix would cost n² space for a sparse map.', 'Turning an edge list into adjacency lists before a graph search.'),
      N(3, 'Walks the highways in the order they were typed.', 'Each highway belongs in the lists of both its cities.', 'Destructuring names the cities a and b and the toll.', 'Typed order only affects the order of equal-cost choices, not the answer.', 'Loading a weighted road map.'),
      N(4, 'Records that from a you can reach b for this toll.', 'Relaxing a city\'s roads needs the neighbour and the price.', 'push appends [b, toll] to a\'s list.', 'An object { to, toll } reads better but costs more to type in the listing.', 'Building weighted adjacency lists.'),
      N(5, 'Records the same highway from b back to a.', 'Highways are two-way.', 'The mirror of the line above.', 'A directed map would leave this out.', 'Two-way weighted links.'),
      N(7, 'Makes a cost table: one row per city, one column per number of discounts used.', 'Arriving with 0 discounts used and arriving with 1 used are different situations; both must be remembered.', 'Every entry starts at Infinity, meaning "not reached yet".', 'Keeping only one cost per city would forget that a dearer arrival may still hold more discounts.', 'Shortest paths with a limited resource (coupons, fuel stops, edge skips).'),
      N(8, 'Sets the start: city 0 with no discounts used costs 0.', 'The trip begins there for free.', 'A single assignment into the table.', 'Nothing else is known to be reachable yet.', 'The source of every Dijkstra run.'),
      N(9, 'Puts the start place in the waiting list as [cost, city, used].', 'Dijkstra always expands the cheapest waiting place next.', 'An array of triples, kept sorted by cost before each pick.', 'A binary heap picks the cheapest in O(log size); sorting a tiny array is easier to follow.', 'The priority queue of Dijkstra\'s algorithm.'),
      N(10, 'Prepares d, the cost of the place being expanded.', 'Declared before the loop so every step can show it.', 'Filled from the queue each pass.', 'A const inside the loop would hide it between passes.', 'Loop variables of a graph search.'),
      N(11, 'Prepares city, the city being expanded.', 'Declared before the loop so every step can show it.', 'Filled from the queue each pass.', 'Same reason as d.', 'Loop variables of a graph search.'),
      N(12, 'Prepares used, the discounts already spent at that place.', 'Together with city it names the state being expanded.', 'Filled from the queue each pass.', 'Same reason as d.', 'Loop variables of a graph search over states.'),
      N(13, 'Keeps going while some place is still waiting.', 'An empty queue means every reachable place was expanded.', 'Checks the queue length before each pass.', 'Counting passes instead would not know when to stop.', 'The main loop of Dijkstra\'s algorithm.'),
      N(14, 'Orders the waiting places from cheapest to dearest.', 'The cheapest waiting place cannot be improved any more, so it is safe to expand.', 'sort by the first number of each triple.', 'A heap does this in O(log size) per pick; sorting keeps the listing short.', 'Picking the next node in Dijkstra.'),
      N(15, 'Takes the cheapest place off the queue.', 'This is the place to expand now.', 'shift removes the first triple; destructuring fills d, city and used.', 'pop on a reverse-sorted array would be faster but less obvious.', 'Popping the minimum of a priority queue.'),
      N(16, 'Checks whether the cheapest place is the last city.', 'Places come off in order of cost, so the first time city n - 1 appears its cost is the answer.', 'A comparison with n - 1, whatever number of discounts was used.', 'Waiting until the queue empties also works but does extra work.', 'Early exit in single-target Dijkstra.'),
      N(17, 'Returns the cost of reaching the last city.', 'No other waiting place is cheaper, so no cheaper arrival exists.', 'Returns d straight away.', 'Taking the minimum over the last row at the end gives the same number.', 'The answer of a single-target shortest-path search.'),
      N(19, 'Checks whether this queue entry is out of date.', 'A cheaper cost for the same place may have been found after this entry was queued.', 'Compares d with the best known cost of (city, used).', 'Without the check the stale entry would be expanded again, which is wasted work but still correct.', 'Lazy deletion in a priority queue.'),
      N(20, 'Skips the out-of-date entry.', 'Its place was already expanded at a lower cost.', 'continue jumps to the next pass of the while loop.', 'Removing old entries from the queue when improving would need a searchable heap.', 'Lazy deletion in Dijkstra.'),
      N(22, 'Looks at each highway leaving city.', 'Each highway gives up to two new places: pay full, or pay half with a discount.', 'for...of gives next (the city reached) and toll.', 'Order does not matter for the final answer.', 'Relaxing edges in a graph search.'),
      N(23, 'Checks whether paying the full toll improves the next city at the same discount count.', 'Only an improvement is worth recording and queueing.', 'Compares d + toll with the best known cost of (next, used).', 'Queueing every option without checking would flood the queue.', 'Edge relaxation.'),
      N(24, 'Records the cheaper full-price cost for (next, used).', 'It is the best known way to stand in next with this many discounts spent.', 'Writes into the cost table.', 'Nothing simpler keeps the table correct.', 'Edge relaxation.'),
      N(25, 'Queues (next, used) at its new cost.', 'It must be expanded later in cost order.', 'push adds a triple; the next sort puts it in place.', 'Updating an existing entry would need its position in the queue.', 'Feeding a priority queue.'),
      N(27, 'Checks whether a discount is left and paying half improves the next city with one more discount used.', 'Using a discount moves to a different column of the table, so it is a separate choice.', 'Half the toll is rounded down with Math.floor; used must stay below the limit.', 'Spending discounts greedily on the first roads would waste them on cheap tolls.', 'Branching on a limited resource in a shortest-path search.'),
      N(28, 'Records the cheaper half-price cost for (next, used + 1).', 'It is the best known way to stand in next having spent one more discount.', 'Writes into the next column of the table.', 'Nothing simpler keeps the table correct.', 'Relaxation in a layered graph.'),
      N(29, 'Queues (next, used + 1) at its new cost.', 'It must be expanded later in cost order.', 'push adds the triple with the halved toll paid.', 'Recomputing the cost from the table gives the same number.', 'Feeding a priority queue.'),
      N(33, 'Returns -1: the last city was never taken off the queue.', 'The queue ran dry, so no road leads from city 0 to city n - 1.', 'A constant; it is only reached when the target is cut off.', 'Checking connectivity first with a separate search would add work.', 'The "unreachable" answer of a shortest-path search.'),
    ],
    complexity: { time: 'O(k · m · log(k · m))', space: 'O(k · (n + m))', reason: 'With k = discounts + 1 copies of every city, each highway is relaxed twice per copy; with a heap each push and pop costs a log factor. The cost table has n · k entries and the queue up to O(k · m).' },
  },
  teaching: {
    statement: 'There are n cities numbered 0 to n - 1 and a list of two-way highways, each with a toll. You also hold a number of discount tickets: using one on a highway lets you pay half its toll, rounded down. Each ticket works once, and a highway can take at most one ticket. Find the least total toll to travel from city 0 to city n - 1, or return -1 if that city cannot be reached.',
    inputFormat: 'n: the number of cities. highways: lines "a b toll" (two different cities and a non-negative toll). discounts: how many tickets you hold.',
    outputFormat: 'One whole number: the cheapest total toll from city 0 to city n - 1, or -1 if no route exists.',
    intuition: 'Where you stand is not enough to describe your situation: how many tickets you still hold matters too. Make each (city, tickets used) pair a node. Driving a highway at full price keeps the ticket count; driving it at half price adds one. Now it is an ordinary shortest-path problem with non-negative costs.',
    bruteForce: 'Try every route that never repeats a city. On one route the tickets save most on the largest tolls, so sort the route\'s tolls and halve the biggest ones. The number of routes can grow exponentially.',
    optimal: 'Dijkstra over the (city, tickets used) states: about (discounts + 1) copies of the map, each highway giving a full-price and a half-price move. O(k · m log(k · m)) with a heap.',
    edgeCases: ['Zero tickets: the problem becomes plain Dijkstra.', 'A toll of 0 stays 0 when halved, so a ticket on it is wasted.', 'Odd tolls round down when halved: 7 becomes 3.', 'City n - 1 cut off from city 0: the answer is -1.', 'A single highway straight from 0 to n - 1.'],
    mistakes: ['Keeping one best cost per city only: a dearer arrival that still holds tickets can win later.', 'Rounding the half toll up instead of down.', 'Letting one highway take two tickets, or reusing a ticket.', 'Spending tickets on the first highways greedily instead of where they save most.'],
    hints: ['What else, besides the city, decides how cheaply you can finish the trip?', 'If you copied the map once for each number of tickets used, what would a half-price highway connect?', 'Are all costs non-negative? Which shortest-path algorithm does that allow?'],
    interview: 'Say the state is (city, tickets used) and that the graph of states has non-negative weights, so Dijkstra applies. Mention the stale-entry check, the early exit at the target, and that the table has (discounts + 1) columns. The same layering solves "shortest path with k free edges" and "cheapest flights within k stops" style questions.',
  },
  examples: [
    { name: 'The ticket changes the route', raw: { n: '4', highways: '0 1 10\n1 3 10\n0 2 3\n2 3 18', discounts: '1' }, why: 'Without a ticket 0-1-3 costs 20 and wins; with one, halving the 18 makes 0-2-3 cost 12, beating 0-1-3 at 15.' },
    { name: 'No tickets', raw: { n: '3', highways: '0 1 4\n1 2 6\n0 2 11', discounts: '0' }, why: 'Plain cheapest route: 4 + 6 = 10 beats the direct 11.' },
    { name: 'Target cut off', raw: { n: '4', highways: '0 1 5\n2 3 7', discounts: '2' }, why: 'City 3 is in a separate piece of the map, so the answer is -1 whatever the tickets.' },
    { name: 'Free road and odd tolls', raw: { n: '5', highways: '0 1 0\n1 4 7\n0 2 9\n2 3 1\n3 4 2\n1 3 3', discounts: '2' }, why: 'The 0 toll gains nothing from a ticket; route 0-1-3-4 halves 3 and 2 to 1 and 1, total 2.' },
    { name: 'Detour beats the direct road', raw: { n: '4', highways: '0 2 10\n0 1 1\n1 2 1\n2 3 20', discounts: '0' }, why: 'City 2 is first queued at 10, then improved to 2 through city 1, so the old entry at 10 comes off the queue out of date and is skipped. Answer 22.' },
    { name: 'Single highway', raw: { n: '2', highways: '0 1 9', discounts: '3' }, why: 'The smallest case: one highway, and only one ticket can be used on it (9 becomes 4).' },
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
    const m = randInt(rand, 1, Math.min(MAX_EDGES, pairs.length));
    const lines = pairs.slice(0, m).map(([a, b]) => `${S(a)} ${S(b)} ${S(rand() < 0.15 ? 0 : randInt(rand, 1, MAX_TOLL))}`);
    return { n: S(n), highways: lines.join('\n'), discounts: S(randInt(rand, 0, MAX_DISCOUNTS)) };
  },
});
