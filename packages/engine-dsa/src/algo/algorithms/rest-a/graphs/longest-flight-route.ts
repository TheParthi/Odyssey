import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Flight = [number, number];

interface In {
  readonly n: number;
  readonly flights: Flight[];
}

const header = solveNote(
  'returns the route from city 1 to city n through the most cities (the smallest such route when several tie), or [] when city n cannot be reached',
  'n, the number of cities (numbered 1 to n), and flights, the one-way flights as [from, to] pairs',
  'A plain function over an adjacency list; the flight map is read once and never changed.',
  'Planning the longest chain of dependent steps between a fixed start and a fixed finish.',
);

const MAX_N = 7;
const MAX_M = 10;
const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const dist: Array<number | null> = Array.from({ length: n + 1 }, (): number | null => null);
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  let settled: number[] = [];
  let frontier: string[] = [];
  let frontierLabel = 'cities in topological order (every flight goes from earlier to later)';
  let path: number[] = [];
  if (Array.isArray(v['len'])) {
    (v['len'] as unknown[]).forEach((x, k) => {
      if (k > 0 && typeof x === 'number' && x > 0) dist[k] = x;
    });
  }
  if (Array.isArray(v['order']) && !Array.isArray(v['route'])) {
    const order = nums(v['order']);
    frontier = order.map(S);
    if (typeof v['head'] === 'number') settled = order.slice(0, v['head']);
    const u = typeof v['u'] === 'number' ? v['u'] : null;
    current = u;
    if (u !== null && typeof v['v'] === 'number') edge = [u, v['v']];
  } else {
    path = nums(v['route']);
    current = typeof v['city'] === 'number' ? v['city'] : null;
    if (current !== null && typeof v['next'] === 'number' && v['next'] <= n) edge = [current, v['next']];
    const best = nums(v['best']);
    frontier = Array.isArray(v['len']) ? path.map(S) : [`best so far: [${best.join(', ')}]`];
    frontierLabel = Array.isArray(v['len']) ? 'route built so far (dist = cities on the longest way on to n)' : 'longest route to n found so far';
    settled = path;
  }
  const treeEdges: Array<readonly [number, number]> = path.slice(1).map((c, k): readonly [number, number] => [path[k] ?? 0, c]);
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.flights.map(([a, b]) => ({ u: a, v: b, w: 1 })),
    directed: true,
    current,
    settled,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges,
  };
}

function acyclic(n: number, flights: ReadonlyArray<Flight>): boolean {
  const alive = new Set<number>(Array.from({ length: n }, (_, k): number => k + 1));
  let progress = true;
  while (progress) {
    progress = false;
    for (const x of [...alive]) {
      if (!flights.some(([a, b]) => b === x && alive.has(a))) {
        alive.delete(x);
        progress = true;
      }
    }
  }
  return alive.size === 0;
}

export const longestFlightRoute = problem<In, number[]>({
  id: 'longest-flight-route',
  title: 'Longest Flight Route',
  source: restCredit(1269, 'Longest Flight Route', [
    tufPage('longest-flight-route', 'Longest Flight Route'),
    page('CSES Problem Set 1680 "Longest Flight Route" (similar problem)', 'https://cses.fi/problemset/task/1680', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1269'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 2 to ${S(MAX_N)}. Cities are numbered 1 to n.` },
    { name: 'flights', label: 'One-way flights', hint: `One flight per line as "from to", two different cities from 1 to n. 1 to ${S(MAX_M)} flights, no flight listed twice, and no way to fly in a circle.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} cities and 1–${S(MAX_M)} one-way flights with no cycle and no repeated flight. (The original allows 10⁵ cities and 2 · 10⁵ flights.) Several longest routes can exist; Odyssey asks for the smallest one, compared city by city, so answers can be checked.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const ls = lines(raw['flights']);
    if (ls.length === 0) return err('flights', 'Enter at least one flight as "from to".');
    if (ls.length > MAX_M) return err('flights', `${S(ls.length)} flights is over the limit of ${S(MAX_M)}.`);
    const flights: Flight[] = [];
    const seen = new Set<string>();
    for (const [i, line] of ls.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('flights', `Line ${S(i + 1)} ("${line}") should be "from to": two whole numbers.`);
      const a = Number(parts[0]);
      const b = Number(parts[1]);
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('flights', `Line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (a === b) return err('flights', `Line ${S(i + 1)}: a flight from ${S(a)} to itself would be a cycle.`);
      const key = `${S(a)} ${S(b)}`;
      if (seen.has(key)) return err('flights', `Line ${S(i + 1)}: the flight ${key} is listed twice.`);
      seen.add(key);
      flights.push([a, b]);
    }
    if (!acyclic(n.input, flights)) return err('flights', 'These flights let you fly in a circle; the network must have no cycle.');
    return { ok: true, input: { n: n.input, flights } };
  },
  oracle({ n, flights }) {
    const toEnd: number[] = new Array<number>(n + 1).fill(0);
    toEnd[n] = 1;
    for (let round = 0; round < n; round++) {
      for (const [a, b] of flights) {
        const via = toEnd[b] ?? 0;
        if (via > 0 && via + 1 > (toEnd[a] ?? 0)) toEnd[a] = via + 1;
      }
    }
    if ((toEnd[1] ?? 0) === 0) return [];
    const route: number[] = [1];
    let at = 1;
    while (at !== n) {
      const want = (toEnd[at] ?? 0) - 1;
      const options = flights.filter(([a, b]) => a === at && toEnd[b] === want).map(([, b]) => b);
      at = Math.min(...options);
      route.push(at);
    }
    return route;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Try every route from city 1',
    idea: 'Sort each city\'s flights by destination and walk every route out of city 1 depth-first. Each time a route reaches city n, keep it if it has more cities than the best so far. Routes come out in increasing order, so the first longest one is the smallest. A DAG can have exponentially many routes, so this is slow.',
    watch: ['u', 'v', 'list', 'best', 'route', 'city', 'next'],
    listing: `function solve({ n, flights }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of flights) {
    adj[u].push(v);
  }
  for (const list of adj) {
    list.sort((x, y) => x - y);
  }
  let best = [];
  const route = [1];
  function explore(city) {
    if (city === n) {
      if (route.length > best.length) {
        best = route.slice();
      }
      return;
    }
    for (const next of adj[city]) {
      route.push(next);
      explore(next);
      route.pop();
    }
  }
  explore(1);
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of destinations for every city.', 'Walking routes needs the flights leaving each city quickly.', 'Index 0 is unused, so city k sits at index k.', 'Scanning the whole flight list at each city works but is slower.', 'Building an adjacency list from an edge list.'),
      N(3, 'Reads the flights one at a time.', 'Each flight u → v must be recorded once.', 'Destructuring splits each pair into u and v.', 'An index loop over flights reads the same pairs.', 'Loading a directed graph.'),
      N(4, 'Records that v can be reached from u by one flight.', 'Flights are one-way, so only u\'s list gains v.', 'push adds v to the end of adj[u].', 'Adding u to adj[v] too would allow flying backwards, which is wrong.', 'Storing a directed edge.'),
      N(6, 'Visits every city\'s destination list.', 'Each list is about to be put in increasing order.', 'for...of hands over each inner array itself, so sorting it changes adj.', 'Sorting the flight pairs before building adj gives the same lists.', 'Preparing a graph for ordered exploration.'),
      N(7, 'Sorts the destinations from smallest to largest.', 'Then routes are explored in increasing order, so the first longest one found is the smallest.', 'The comparator x - y sorts numbers by value, not as text.', 'Comparing every new longest route with the best one would avoid sorting.', 'Getting a lexicographic order from depth-first search.'),
      N(9, 'Starts with no route found.', 'If city n is never reached, the answer stays empty.', 'An empty array has length 0, so any real route beats it.', 'Using null would need a separate check at the end.', 'A running best with an empty start.'),
      N(10, 'Starts the current route at city 1.', 'Every route must begin there.', 'The array grows and shrinks as the search goes deeper and comes back.', 'Copying the route into every call would cost more memory.', 'Backtracking with one shared path array.'),
      N(11, 'Enters explore: continue every route from city.', 'The route so far ends at city.', 'It recurses into every flight leaving city.', 'Memoizing the longest continuation per city turns this into the optimal DP.', 'Depth-first enumeration of paths.'),
      N(12, 'Checks whether the route has reached city n.', 'A route is complete once it lands on n.', 'No route can leave n and come back, because the network has no cycle.', 'Continuing past n would only find routes that never return to it.', 'The base case of a path search.'),
      N(13, 'Checks whether this route has more cities than the best one.', 'Only a strictly longer route replaces it, so among equals the first, smallest, one stays.', 'Compares the two array lengths.', 'Using >= would keep the last tied route instead of the smallest.', 'Keeping a maximum with a tie rule.'),
      N(14, 'Saves a copy of the current route as the best.', 'The route array keeps changing, so a snapshot is needed.', 'slice() copies the array.', 'Storing route itself would later be emptied by the backtracking.', 'Recording a solution during backtracking.'),
      N(16, 'Stops this branch of the search.', 'A route that reached n is finished.', 'return goes back to the caller, which tries its next flight.', 'Not returning would explore flights out of n for nothing.', 'Ending a recursive branch.'),
      N(18, 'Tries every flight out of city, smallest destination first.', 'The longest route may continue with any of them.', 'next walks through the sorted adj[city].', 'Only the best continuation matters, but finding it means trying all.', 'Branching over choices in a search.'),
      N(19, 'Adds next to the end of the route.', 'The route now ends at next.', 'push extends the shared route array.', 'Passing route.concat(next) would make a new array at every step.', 'The "choose" step of backtracking.'),
      N(20, 'Continues every route from next.', 'All routes that start with the current prefix are explored.', 'The recursive call returns when they are all done.', 'No cycle exists, so the recursion always ends.', 'The "explore" step of backtracking.'),
      N(21, 'Removes next again.', 'The route must return to ending at city before the next flight is tried.', 'pop removes the last city.', 'Forgetting it would glue unrelated flights together.', 'The "un-choose" step of backtracking.'),
      N(24, 'Starts the search at city 1.', 'Every route begins there.', 'explore(1) runs the whole depth-first search.', 'Starting from every city would answer a different question.', 'Launching a recursion.'),
      N(25, 'Returns the best route, or [] when none reached n.', 'Every route out of city 1 has been tried.', 'best holds the first longest route, which is the smallest one.', 'Returning best.length would give only the number of cities.', 'Finishing a search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n + m)', reason: 'A DAG can have exponentially many routes from 1, each walked separately and copied in O(n); the recursion depth is at most n and the lists hold m flights.' },
  },
  optimal: {
    name: 'Topological order, then longest way to n per city',
    idea: 'Put the cities in topological order with Kahn\'s algorithm. Going through that order backwards, len[u] becomes the most cities on any route from u to n (0 if n cannot be reached). Then walk from city 1, always flying to the smallest city whose len is exactly one less: that builds the longest route, and the smallest among ties.',
    watch: ['u', 'v', 'indeg', 'order', 'c', 'head', 'len', 'k', 'route', 'city', 'next'],
    listing: `function solve({ n, flights }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  const indeg = new Array(n + 1).fill(0);
  for (const [u, v] of flights) {
    adj[u].push(v);
    indeg[v] += 1;
  }
  const order = [];
  for (let c = 1; c <= n; c++) {
    if (indeg[c] === 0) {
      order.push(c);
    }
  }
  for (let head = 0; head < order.length; head++) {
    for (const v of adj[order[head]]) {
      indeg[v] -= 1;
      if (indeg[v] === 0) {
        order.push(v);
      }
    }
  }
  const len = new Array(n + 1).fill(0);
  len[n] = 1;
  for (let k = order.length - 1; k >= 0; k--) {
    const u = order[k];
    for (const v of adj[u]) {
      if (len[v] > 0 && len[v] + 1 > len[u]) {
        len[u] = len[v] + 1;
      }
    }
  }
  if (len[1] === 0) {
    return [];
  }
  const route = [1];
  let city = 1;
  while (city !== n) {
    let next = n + 1;
    for (const v of adj[city]) {
      if (len[v] === len[city] - 1 && v < next) {
        next = v;
      }
    }
    route.push(next);
    city = next;
  }
  return route;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of destinations for every city.', 'Both the topological sort and the DP walk the flights leaving each city.', 'Index 0 is unused, so city k sits at index k.', 'An adjacency matrix would cost n² memory for few flights.', 'Building an adjacency list from an edge list.'),
      N(3, 'Makes an in-degree counter for every city, all zero.', 'A city may join the order only when no unprocessed flight points into it.', 'indeg[c] counts flights into c still waiting.', 'Recounting incoming flights each time would cost far more.', 'Kahn\'s algorithm for topological order.'),
      N(4, 'Reads the flights one at a time.', 'Each flight must be stored and counted.', 'Destructuring splits each pair into u and v.', 'An index loop over flights reads the same pairs.', 'Loading a directed graph.'),
      N(5, 'Records the flight u → v.', 'Flights are one-way, so only u\'s list gains v.', 'push adds v to the end of adj[u].', 'Storing reversed flights instead would compute routes from 1 rather than to n.', 'Storing a directed edge.'),
      N(6, 'Counts one more flight arriving at v.', 'v must wait in the order until u has been placed.', 'indeg[v] goes up by one per incoming flight.', 'A boolean "has incoming" would not know when the last one is gone.', 'Counting in-degrees.'),
      N(8, 'Makes the list that will hold the topological order.', 'It doubles as the queue of Kahn\'s algorithm.', 'Cities are appended when they become free; head reads them in turn.', 'A separate queue and result list would hold the same cities twice.', 'An array used as a queue.'),
      N(9, 'Looks at every city once.', 'Cities with no incoming flight can start the order.', 'c runs from 1 to n.', 'Collecting them while reading flights is not possible, since later flights may arrive.', 'Seeding a topological sort.'),
      N(10, 'Checks whether city c has no incoming flight.', 'Only such a city can come first.', 'indeg[c] === 0 means nothing must come before c.', 'Every DAG has at least one such city.', 'Finding the sources of a DAG.'),
      N(11, 'Puts c in the order.', 'It is free to be placed now.', 'push appends it to the queue.', 'The order among free cities does not change the DP results.', 'Seeding a topological sort.'),
      N(14, 'Takes the cities from the order one by one.', 'Placing a city frees the flights leaving it.', 'head moves along order while order keeps growing at the back.', 'Using order.shift() would cost O(n) per removal.', 'Driving Kahn\'s algorithm.'),
      N(15, 'Goes through every flight leaving the city at order[head].', 'Each such flight no longer blocks its destination.', 'v walks through that city\'s adjacency list.', 'Scanning all flights each time would be O(m) per city.', 'Releasing edges in topological sorting.'),
      N(16, 'Marks the flight into v as handled.', 'v is ready once every flight into it is handled.', 'indeg[v] goes down by one.', 'A visited flag alone could free v too early.', 'Kahn\'s algorithm for topological order.'),
      N(17, 'Checks whether v has no flights left coming in.', 'Only then can v be placed in the order.', 'indeg[v] === 0 after the decrement.', 'Checking before decrementing would be off by one.', 'Detecting a newly free vertex.'),
      N(18, 'Appends v to the order.', 'Every city before it in any flight is already placed.', 'push adds it to the back of the queue.', 'A stack would also give a valid order.', 'Kahn\'s algorithm for topological order.'),
      N(22, 'Makes len: the most cities on a route from each city to n, 0 when none.', 'The longest route from 1 is len[1] cities long.', 'All entries start at 0, meaning "cannot reach n yet".', 'Using -1 for "unreachable" works too but needs the same care.', 'Initialising a DP on a DAG.'),
      N(23, 'Sets len[n] to 1: the route that is just city n.', 'Every route to n ends with n itself.', 'This seeds the DP; every other value is built from it.', 'Counting flights instead of cities would start at 0 and need another "unreachable" mark.', 'The base case of a path DP.'),
      N(24, 'Walks the order from the back.', 'Every destination of u comes after u in the order, so its len is final when u is handled.', 'k runs from the last index down to 0.', 'Memoized DFS from city 1 computes the same values without a topological order.', 'Reverse topological DP.'),
      N(25, 'Takes the city u at position k.', 'Its len is about to be computed from its destinations.', 'order[k] reads the city.', 'Indexing order directly everywhere would hide which city is being handled.', 'Reading the next item of a fixed order.'),
      N(26, 'Goes through every flight out of u.', 'The longest way from u starts with one of them.', 'v walks through adj[u].', 'Only the best flight matters, but finding it means trying all.', 'Relaxing edges in a DAG DP.'),
      N(27, 'Checks whether flying to v reaches n with more cities than u has so far.', 'Only destinations that can reach n are useful, and only a longer route improves u.', 'len[v] > 0 means v reaches n; len[v] + 1 counts u as well.', 'Dropping the len[v] > 0 test would let u "reach" n through a dead end.', 'Longest-path relaxation with unreachable states.'),
      N(28, 'Records the longer route from u.', 'u, then the longest route from v, has len[v] + 1 cities.', 'len[u] becomes len[v] + 1.', 'Storing the chosen v as a parent link would also let us print the route.', 'Relaxation in a DAG longest-path DP.'),
      N(32, 'Checks whether city 1 cannot reach n at all.', 'Then there is no route to return.', 'len[1] is still 0 exactly when no route exists.', 'A separate reachability search would tell the same.', 'Handling the "impossible" case.'),
      N(33, 'Returns an empty route.', 'The task asks for [] when n cannot be reached.', 'An empty array literal.', 'Returning [-1] or a message is a different convention.', 'Reporting that no answer exists.'),
      N(35, 'Starts the answer route at city 1.', 'Every route begins there.', 'Cities are appended as the walk goes on.', 'Rebuilding from parent links would build it backwards and reverse it.', 'Reconstructing a path from DP values.'),
      N(36, 'Puts the walker at city 1.', 'The walk follows the DP from the start to n.', 'city is the last city of the route so far.', 'Reading route[route.length - 1] each time would work but is noisier.', 'Reconstructing a path from DP values.'),
      N(37, 'Keeps walking until the route reaches n.', 'The route is complete once it ends at n.', 'Each pass adds one city, so at most n - 1 passes run.', 'A for loop over len[1] - 1 steps would do the same.', 'Following DP values step by step.'),
      N(38, 'Starts the next-city choice above every real city.', 'The smallest suitable destination is wanted.', 'n + 1 loses to any real city number.', 'Infinity works too.', 'A running minimum with a sentinel.'),
      N(39, 'Looks at every flight out of the current city.', 'One of them continues a longest route.', 'v walks through adj[city].', 'Sorting the lists first would let the first match be the smallest.', 'Choosing among DP successors.'),
      N(40, 'Checks that v continues a longest route and is smaller than the choice so far.', 'len[v] = len[city] - 1 means the route through v stays longest; the smallest such v gives the smallest route.', 'Both conditions must hold.', 'Taking the first match without sorting would give some longest route, not the smallest.', 'Tie-breaking while rebuilding a path.'),
      N(41, 'Chooses v as the next city for now.', 'It is the smallest suitable destination seen so far.', 'next is overwritten with v.', 'Keeping the whole list of options is unnecessary.', 'Updating a running minimum.'),
      N(44, 'Adds the chosen city to the route.', 'It is the next city on the longest, smallest route.', 'push appends next.', 'Building the route backwards would need a reverse.', 'Reconstructing a path.'),
      N(45, 'Moves the walker to the chosen city.', 'The next pass continues from there.', 'city becomes next.', 'Reading the last route entry would do the same.', 'Advancing a walk.'),
      N(47, 'Returns the longest route from 1 to n.', 'The walk has reached n.', 'route has len[1] cities.', 'Returning only len[1] would give the number of cities without the route.', 'Finishing a DP with reconstruction.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Kahn\'s algorithm, the reverse DP and the walk each look at every city and flight a constant number of times; the lists and arrays hold n cities and m flights.' },
  },
  teaching: {
    statement: 'There are n cities numbered 1 to n and a list of one-way flights between them. The flights never let you fly around in a circle. Find a route from city 1 to city n that passes through as many cities as possible, and return the cities in visiting order. If several routes tie, return the smallest one when the routes are compared city by city. If city n cannot be reached from city 1, return an empty list.',
    inputFormat: 'n: the number of cities. flights: one "from to" pair per line for a one-way flight. The flights have no cycle.',
    outputFormat: 'The route as a list of cities, starting with 1 and ending with n, or [] if no route exists.',
    intuition: 'Because the flights have no cycle, the cities can be ordered so every flight points forward. Going backwards through that order, the longest way from a city to n is one more than the best longest way from any city it flies to. With that number for every city, the route itself is rebuilt by always stepping to a city whose number is one smaller.',
    bruteForce: 'Enumerate every route from city 1 by depth-first search and keep the one with the most cities: exponential in the worst case.',
    optimal: 'Topological order (Kahn), a reverse DP of "most cities from here to n", then a forward walk choosing the smallest city that keeps the route longest: O(n + m).',
    edgeCases: [
      'City n is unreachable from city 1: return [].',
      'A direct flight 1 → n exists alongside longer routes: the longer route must win.',
      'Several longest routes: the statement fixes the smallest one so answers can be compared.',
      'With 10^5 cities and 2 · 10^5 flights, enumerating routes or anything quadratic is too slow.',
    ],
    mistakes: [
      'Using a shortest-path BFS, which finds the route with the fewest cities.',
      'Letting a city that cannot reach n count as a stepping stone (forgetting the len[v] > 0 test).',
      'Computing longest paths from 1 and then following them forward, which can wander into cities that never reach n.',
    ],
    hints: [
      'If you knew, for every city, the most cities on a route from it to n, what would the answer be for city 1?',
      'In which order must cities be handled so those values are ready when needed?',
      'Once the numbers are known, how do you rebuild the actual route?',
    ],
    interview: 'Say that longest path is hard in general but linear on a DAG thanks to topological order. Describe the DP toward n with an "unreachable" value, then path reconstruction. O(n + m) time and memory; recursion depth is a risk with 10^5 cities, so prefer Kahn over recursive DFS.',
  },
  examples: [
    { name: 'Two longest routes tie', raw: { n: '5', flights: '1 2\n2 5\n1 3\n3 4\n4 5\n2 4' }, why: 'Both 1 → 2 → 4 → 5 and 1 → 3 → 4 → 5 visit 4 cities; the smaller one, starting 1, 2, is returned.' },
    { name: 'Direct flight is not enough', raw: { n: '4', flights: '3 4\n2 3\n1 2\n1 4' }, why: 'Flying 1 → 4 directly visits only 2 cities; the chain 1 → 2 → 3 → 4 visits all 4. The flights are listed backwards on purpose.' },
    { name: 'City n unreachable', raw: { n: '4', flights: '2 4\n1 3' }, why: 'No route leads from 1 to 4, so the answer is [].' },
    { name: 'Smallest input', raw: { n: '2', flights: '1 2' }, why: 'Two cities and one flight: the route is [1, 2].' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 2 : randInt(rand, 2, MAX_N);
    const order: number[] = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const tmp = order[k] ?? 0;
      order[k] = order[j] ?? 0;
      order[j] = tmp;
    }
    if (rand() < 0.75 && order.indexOf(1) > order.indexOf(n)) {
      const a = order.indexOf(1);
      const b = order.indexOf(n);
      order[a] = n;
      order[b] = 1;
    }
    const m = randInt(rand, 1, Math.min(MAX_M, (n * (n - 1)) / 2));
    const seen = new Set<string>();
    const out: string[] = [];
    while (out.length < m) {
      const a = randInt(rand, 0, n - 2);
      const b = randInt(rand, a + 1, n - 1);
      const key = `${S(order[a] ?? 1)} ${S(order[b] ?? 2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
    return { n: S(n), flights: out.join('\n') };
  },
});
