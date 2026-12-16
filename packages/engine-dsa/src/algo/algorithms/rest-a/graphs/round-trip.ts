import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Road = [number, number];

interface In {
  readonly n: number;
  readonly edges: Road[];
}

const header = solveNote(
  'returns a round trip [a, b, …, a] through at least three different cities, or [] when the road map has no loop',
  'n and edges',
  'A plain function over an adjacency list; the search needs nothing more.',
  'Detecting a loop in an undirected network (cables, roads, friendships) and showing one concrete loop.',
);

const MAX_N = 8;
const MAX_M = 10;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  let dist: Array<number | null> = Array.from({ length: n + 1 }, (): number | null => null);
  let frontier: string[] = [];
  let frontierLabel = 'nothing waiting yet';
  if (Array.isArray(v['dist'])) {
    dist = (v['dist'] as unknown[]).map((d): number | null => (typeof d === 'number' && d >= 0 ? d : null));
    const queue = nums(v['queue']);
    const q = typeof v['q'] === 'number' ? v['q'] : 0;
    frontier = queue.slice(q).map(S);
    frontierLabel = 'queue of cities whose roads are still to be explored (dist = roads from a)';
  } else if (Array.isArray(v['tin'])) {
    dist = (v['tin'] as unknown[]).map((d): number | null => (typeof d === 'number' && d > 0 ? d : null));
    const bridge = Array.isArray(v['bridge']) ? (v['bridge'] as unknown[]) : [];
    frontier = input.edges.flatMap(([x, y], k) => (bridge[k] === true ? [`${S(x)}–${S(y)}`] : []));
    frontierLabel = 'roads proven to be bridges (on no loop); dist = visit time tin';
  }
  dist[0] = null;
  const trip = nums(v['trip']);
  const treeEdges: Array<readonly [number, number]> = trip.slice(1).map((c, i): readonly [number, number] => [trip[i] ?? c, c]);
  let current: number | null = null;
  if (typeof v['cur'] === 'number') current = v['cur'];
  else if (typeof v['u'] === 'number') current = v['u'];
  else if (Array.isArray(v['queue']) && typeof v['q'] === 'number') current = nums(v['queue'])[v['q']] ?? null;
  let edge: readonly [number, number] | null = null;
  if (typeof v['a'] === 'number' && typeof v['b'] === 'number') edge = [v['a'], v['b']];
  else if (typeof v['u'] === 'number' && typeof v['w'] === 'number') edge = [v['u'], v['w']];
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.edges.map(([x, y]) => ({ u: x, v: y, w: 1 })),
    directed: false,
    current,
    settled: trip,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges,
  };
}

export const roundTrip = problem<In, number[]>({
  id: 'round-trip',
  title: 'Round Trip',
  source: restCredit(1208, 'Round Trip', [
    tufPage('round-trip', 'Round Trip'),
    page('CSES 1669 "Round Trip" (a similar task)', 'https://cses.fi/problemset/task/1669', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1208'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 1 to ${S(MAX_N)}. Cities are numbered 1 to n.` },
    { name: 'edges', label: 'Roads', hint: `One two-way road per line as "u v": two different cities from 1 to n. 0 to ${S(MAX_M)} roads, at most one between any two cities.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} cities and 0–${S(MAX_M)} two-way roads, no road from a city to itself and no repeated road. (The original allows 10⁵ cities and 2 · 10⁵ roads; a small map keeps every step visible.) Many trips can be valid; Odyssey fixes one, described in the statement, so answers can be compared.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const rows = lines(raw['edges']);
    if (rows.length > MAX_M) return err('edges', `${S(rows.length)} roads is over the limit of ${S(MAX_M)}.`);
    const edges: Road[] = [];
    const seen = new Set<string>();
    for (const [i, row] of rows.entries()) {
      const parts = row.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return err('edges', `Line ${S(i + 1)} ("${row}") should be two whole numbers "u v".`);
      const u = Number(parts[0]);
      const w = Number(parts[1]);
      if (u < 1 || u > n.input || w < 1 || w > n.input) return err('edges', `Line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (u === w) return err('edges', `Line ${S(i + 1)}: a road must join two different cities.`);
      const key = `${S(Math.min(u, w))}-${S(Math.max(u, w))}`;
      if (seen.has(key)) return err('edges', `Line ${S(i + 1)}: cities ${S(u)} and ${S(w)} already have a road; at most one is allowed.`);
      seen.add(key);
      edges.push([u, w]);
    }
    return { ok: true, input: { n: n.input, edges } };
  },
  oracle({ n, edges }) {
    const root = (p: number[], x: number): number => {
      let r = x;
      while (p[r] !== r) r = p[r] ?? r;
      return r;
    };
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = edges[e] ?? [0, 0];
      const parent: number[] = Array.from({ length: n + 1 }, (_, i): number => i);
      edges.forEach(([x, y], k) => {
        if (k !== e) parent[root(parent, x)] = root(parent, y);
      });
      if (root(parent, a) !== root(parent, b)) continue;
      const INF = 1000;
      const D: number[][] = Array.from({ length: n + 1 }, (_, i): number[] => Array.from({ length: n + 1 }, (_2, j): number => (i === j ? 0 : INF)));
      const near = (x: number, y: number): boolean => edges.some(([p, q], k) => k !== e && ((p === x && q === y) || (p === y && q === x)));
      for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) if (near(i, j)) (D[i] as number[])[j] = 1;
      for (let m = 1; m <= n; m++) {
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= n; j++) {
            const via = (D[i]?.[m] ?? INF) + (D[m]?.[j] ?? INF);
            if (via < (D[i]?.[j] ?? INF)) (D[i] as number[])[j] = via;
          }
        }
      }
      const from = D[a] ?? [];
      const trip: number[] = [a, b];
      let cur = b;
      while (cur !== a) {
        let next = a;
        for (let w = 1; w <= n; w++) {
          if (near(cur, w) && from[w] === (from[cur] ?? INF) - 1) {
            next = w;
            break;
          }
        }
        trip.push(next);
        cur = next;
      }
      return trip;
    }
    return [];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Remove each road in turn and search for a way back',
    idea: 'Try the roads in the order given. Remove road a–b and run a breadth-first search from a over the other roads. If b is still reachable, road a–b plus the shortest way back from b to a is a loop. Each try rebuilds the map and searches it again, so the work is roads × (cities + roads).',
    watch: ['e', 'a', 'b', 'adj', 'k', 'dist', 'queue', 'q', 'w', 'trip', 'cur'],
    listing: `function solve({ n, edges }) {
  for (let e = 0; e < edges.length; e++) {
    const [a, b] = edges[e];
    const adj = Array.from({ length: n + 1 }, () => []);
    for (let k = 0; k < edges.length; k++) {
      if (k !== e) {
        adj[edges[k][0]].push(edges[k][1]);
        adj[edges[k][1]].push(edges[k][0]);
      }
    }
    const dist = new Array(n + 1).fill(-1);
    dist[a] = 0;
    const queue = [a];
    for (let q = 0; q < queue.length; q++) {
      for (const w of adj[queue[q]]) {
        if (dist[w] === -1) {
          dist[w] = dist[queue[q]] + 1;
          queue.push(w);
        }
      }
    }
    if (dist[b] !== -1) {
      const trip = [a, b];
      let cur = b;
      while (cur !== a) {
        cur = Math.min(...adj[cur].filter((w) => dist[w] === dist[cur] - 1));
        trip.push(cur);
      }
      return trip;
    }
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Picks road number e as the candidate first step of the trip.', 'The fixed answer uses the first listed road that lies on a loop, so roads are tried in input order.', 'e runs over the road indices from 0 to the last.', 'Trying roads in any other order could pick a different, equally valid loop.', 'Testing each edge for "is it on a cycle?".'),
      N(3, 'Names the two ends of the candidate road a and b.', 'The trip would start at a and cross this road to b first.', 'Array destructuring of the pair [a, b].', 'Reading edges[e][0] everywhere would make later lines harder to read.', 'Unpacking an edge into its endpoints.'),
      N(4, 'Creates an empty neighbour list for every city.', 'The map without road e is rebuilt from scratch for this try.', 'n + 1 lists so city numbers 1..n can be used as indices directly.', 'Reusing one list and skipping road e during the search avoids the rebuild.', 'Building an adjacency list for an undirected graph.'),
      N(5, 'Walks over every road k to copy it into the map.', 'All roads except the candidate one are allowed on the way back.', 'k runs over all road indices.', 'Filtering the road list first would need a second array.', 'Building a graph from an edge list.'),
      N(6, 'Skips the candidate road itself.', 'The way back must not reuse road a–b, or the "loop" would just go there and back.', 'Compares the road index with e.', 'Removing the road by value would also work since roads are unique.', 'Deleting one edge from a graph for a test.'),
      N(7, 'Lets the first city of road k reach the second.', 'Roads are two-way, so each road is stored in both directions.', 'Pushes the second end into the first end\'s list.', 'An adjacency matrix would also do for 8 cities but scales badly.', 'Adding an undirected edge, first half.'),
      N(8, 'Lets the second city of road k reach the first.', 'This is the other direction of the same two-way road.', 'Pushes the first end into the second end\'s list.', 'Forgetting this line would turn the map into one-way roads.', 'Adding an undirected edge, second half.'),
      N(11, 'Marks every city as not yet reached.', 'The search records how many roads each city is from a; -1 means unknown.', 'An array of n + 1 entries, all -1.', 'A separate visited set plus a distance map would hold the same facts.', 'Initialising a breadth-first search.'),
      N(12, 'Puts a at distance 0.', 'The search starts at a, the first city of the trip.', 'One assignment into the distance array.', 'Starting from b would build the route the other way round.', 'Seeding a breadth-first search.'),
      N(13, 'Starts the queue with a alone.', 'Cities are explored in the order they were reached, nearest first.', 'An array used as a queue; q below marks its front.', 'shift() on the array would cost O(length) per removal.', 'A queue for breadth-first search.'),
      N(14, 'Takes the next city from the front of the queue.', 'Each reached city must have its roads explored once.', 'q moves forward through the array instead of removing items.', 'A while loop with shift() reads similarly but is slower.', 'The main loop of a breadth-first search.'),
      N(15, 'Looks at each neighbour w of that city.', 'Any unreached neighbour is one road further from a.', 'for...of over the city\'s neighbour list.', 'Sorting neighbours is unnecessary: distances do not depend on the order.', 'Expanding a node in a graph search.'),
      N(16, 'Checks whether w has not been reached yet.', 'The first time a city is reached is along a shortest way in a breadth-first search.', 'dist[w] === -1 means unknown.', 'Using a visited flag would need a separate array.', 'Avoiding revisits in a graph search.'),
      N(17, 'Sets w\'s distance to one more than the current city\'s.', 'w is reached by one more road than the city it came from.', 'Reads the distance of queue[q] and adds 1.', 'Storing a parent instead would give one shortest way, not the lowest-numbered one.', 'Recording BFS layers.'),
      N(18, 'Adds w to the back of the queue.', 'Its own roads still need exploring later.', 'push appends to the array.', 'Exploring w immediately would turn this into a depth-first search.', 'Scheduling a node in breadth-first order.'),
      N(22, 'Checks whether b was reached without road a–b.', 'If it was, road a–b lies on a loop and this is the road the answer uses.', 'dist[b] is -1 only when no other way joins a and b.', 'A union-find over the other roads answers the same yes/no.', 'Testing whether an edge is a bridge.'),
      N(23, 'Starts the trip with a and then b.', 'The trip leaves a over road a–b first.', 'A new array holding the first two cities.', 'Building the way back first and reversing it also works.', 'Recording a path as it is found.'),
      N(24, 'Stands at b, the start of the way back.', 'From b the trip returns to a along a shortest way.', 'cur holds the city the walk is at.', 'Walking from a to b and reversing would fix ties differently.', 'Starting a path reconstruction.'),
      N(25, 'Keeps walking until the trip is back at a.', 'The trip must end where it started.', 'The test runs before each step of the walk.', 'Counting dist[b] steps would stop at the same moment.', 'Walking a path down distance layers.'),
      N(26, 'Moves to the lowest-numbered neighbour one road closer to a.', 'Every step must lower the distance by 1 to stay shortest; the lowest number fixes one answer.', 'Filters neighbours with distance one less and takes Math.min of them.', 'Following BFS parent links would give a valid but different trip.', 'Rebuilding a shortest path with a fixed tie-break.'),
      N(27, 'Adds the new city to the trip.', 'The trip lists cities in the order they are visited.', 'push appends; the last push adds a itself.', 'Adding a once after the loop would need the loop to stop one step early.', 'Extending a path being reconstructed.'),
      N(29, 'Returns the finished round trip.', 'It starts and ends at a and visits at least two other cities.', 'The array [a, b, …, a].', 'Returning only true would answer a different question.', 'Ending the search at the first success.'),
      N(32, 'Returns an empty list when no road lies on a loop.', 'Every road was a bridge, so the map is a forest and no round trip exists.', 'An empty array is the agreed "impossible" answer.', 'Returning null would need the caller to check a second type.', 'The failure answer of an exhaustive search.'),
    ],
    complexity: { time: 'O(m · (n + m))', space: 'O(n + m)', reason: 'For each of the m roads the map is rebuilt and searched, O(n + m) each; one map and one queue exist at a time.' },
  },
  optimal: {
    name: 'Find bridges once, then search once',
    idea: 'One depth-first search with entry times (tin) and low-links (low) marks every bridge, a road on no loop, in O(n + m). The first road that is not a bridge lies on a loop, so a single breadth-first search without it gives the way back. Same answer as the brute force, linear time.',
    watch: ['adj', 'k', 'tin', 'low', 'bridge', 'timer', 'u', 'via', 'w', 's', 'e', 'a', 'b', 'dist', 'queue', 'q', 'trip', 'cur'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (let k = 0; k < edges.length; k++) {
    adj[edges[k][0]].push([edges[k][1], k]);
    adj[edges[k][1]].push([edges[k][0], k]);
  }
  const tin = new Array(n + 1).fill(0);
  const low = new Array(n + 1).fill(0);
  const bridge = new Array(edges.length).fill(false);
  let timer = 0;
  function dfs(u, via) {
    timer++;
    tin[u] = timer;
    low[u] = timer;
    for (const [w, k] of adj[u]) {
      if (tin[w] === 0) {
        dfs(w, k);
        low[u] = Math.min(low[u], low[w]);
        if (low[w] > tin[u]) {
          bridge[k] = true;
        }
      } else if (k !== via) {
        low[u] = Math.min(low[u], tin[w]);
      }
    }
  }
  for (let s = 1; s <= n; s++) {
    if (tin[s] === 0) {
      dfs(s, -1);
    }
  }
  const e = bridge.indexOf(false);
  if (e === -1) {
    return [];
  }
  const [a, b] = edges[e];
  const dist = new Array(n + 1).fill(-1);
  dist[a] = 0;
  const queue = [a];
  for (let q = 0; q < queue.length; q++) {
    for (const [w, k] of adj[queue[q]]) {
      if (k !== e && dist[w] === -1) {
        dist[w] = dist[queue[q]] + 1;
        queue.push(w);
      }
    }
  }
  const trip = [a, b];
  let cur = b;
  while (cur !== a) {
    cur = Math.min(...adj[cur].filter(([w, k]) => k !== e && dist[w] === dist[cur] - 1).map(([w]) => w));
    trip.push(cur);
  }
  return trip;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every city.', 'The map is built once and used by both searches.', 'n + 1 lists so city numbers 1..n index it directly.', 'An adjacency matrix would cost n² memory for the full-size input.', 'Building an adjacency list.'),
      N(3, 'Walks over every road k.', 'Each road has to be stored before any search can run.', 'k runs over all road indices.', 'for...of over edges would lose the index the searches need.', 'Building a graph from an edge list.'),
      N(4, 'Stores road k from its first city to its second, with its index.', 'The index identifies the road, so the search can tell "came back along the same road" from a real loop.', 'Pushes the pair [other end, k].', 'Storing only the city would confuse the parent road with a second road to the parent.', 'Adding an undirected edge with an id.'),
      N(5, 'Stores road k in the other direction too.', 'Roads are two-way.', 'Pushes [first end, k] into the second end\'s list.', 'Leaving it out would make the map one-way and miss loops.', 'Adding the reverse half of an undirected edge.'),
      N(7, 'Starts every entry time at 0, meaning "not visited".', 'tin[u] will record when the search first enters u.', 'An array of n + 1 zeros; real times start at 1.', 'A separate visited array would duplicate this information.', 'Initialising a depth-first search with timestamps.'),
      N(8, 'Creates the low-link array.', 'low[u] will hold the earliest entry time reachable from u\'s subtree using one back road.', 'An array of n + 1 zeros, filled as cities are entered.', 'Recomputing reachability per road is what the brute force does.', 'The extra array of Tarjan\'s bridge algorithm.'),
      N(9, 'Marks every road as not (yet) a bridge.', 'Only roads proven to be bridges get true; the rest lie on loops.', 'One false per road.', 'Collecting bridges in a list would make "first non-bridge" harder to find.', 'A per-edge result array.'),
      N(10, 'Starts the clock at 0.', 'Each city gets the next number when it is first entered.', 'A plain counter shared by all calls of dfs.', 'Using the recursion depth instead would not give unique times.', 'Timestamps for depth-first search.'),
      N(11, 'Enters city u, reached by road via.', 'The search must know which road it arrived by so it does not count that road as a loop.', 'via is a road index, or -1 for a starting city.', 'Passing the parent city instead fails when two roads join the same pair (not possible here, but fragile).', 'Recursive depth-first search with the parent edge.'),
      N(12, 'Advances the clock.', 'u needs a fresh entry time, larger than every earlier one.', 'timer grows by 1.', 'Incrementing after use would give the first city time 0, clashing with "unvisited".', 'Producing the next timestamp.'),
      N(13, 'Records u\'s entry time.', 'Entry times order the cities along the search.', 'tin[u] takes the current clock value.', 'Storing the order in a list would need a lookup to compare times.', 'Timestamping a node on entry.'),
      N(14, 'Starts u\'s low-link at its own entry time.', 'With no back road known yet, the earliest city u can reach is itself.', 'low[u] takes the same clock value.', 'Starting at Infinity would need a special case for leaves.', 'Initialising a low-link.'),
      N(15, 'Looks at each road k from u to a neighbour w.', 'Every road out of u is either a tree road to a new city or a road back to a visited one.', 'Destructures each stored pair [w, k].', 'Visiting neighbours in another order changes the times, not which roads are bridges.', 'Expanding a node in depth-first search.'),
      N(16, 'Checks whether w has never been visited.', 'An unvisited w becomes u\'s child in the search tree.', 'tin[w] === 0 means not entered yet.', 'Checking a visited set would hold the same fact.', 'Telling tree edges from back edges.'),
      N(17, 'Searches from w, arriving by road k.', 'w\'s whole subtree must be explored before u can judge road k.', 'A recursive call; it returns when w\'s subtree is finished.', 'An explicit stack avoids deep recursion for 10⁵ cities; recursion is clearer here.', 'Descending into a child in depth-first search.'),
      N(18, 'Lets u inherit the earliest time its child\'s subtree can reach.', 'Anything w\'s subtree can reach by a back road, u can reach through w.', 'Math.min of the two low-links.', 'Skipping this would mark loop roads as bridges.', 'Propagating low-links upwards.'),
      N(19, 'Checks whether w\'s subtree cannot reach u or anything earlier.', 'Then road k is the only link between that subtree and the rest: a bridge.', 'Compares low[w] with u\'s entry time; strictly greater means no way around.', 'Using >= would be the test for cut cities, not bridges.', 'The bridge condition of Tarjan\'s algorithm.'),
      N(20, 'Marks road k as a bridge.', 'No loop passes through it, so it cannot start a round trip.', 'One true in the per-road array.', 'Pushing k to a list would lose the input order needed later.', 'Recording a bridge.'),
      N(22, 'Handles a road to an already visited city that is not the road we came by.', 'Such a back road closes a loop and can lower u\'s low-link.', 'Skips only the arrival road via; other roads to visited cities count.', 'Comparing cities instead of road indices would treat the arrival road as a loop.', 'Detecting back edges in an undirected graph.'),
      N(23, 'Lowers u\'s low-link to w\'s entry time if that is earlier.', 'u can reach w directly, and w was entered earlier.', 'Math.min with tin[w].', 'Using low[w] here also works for bridges but is not the textbook rule.', 'Updating a low-link from a back edge.'),
      N(27, 'Tries every city as a starting point.', 'The map may be in several pieces; each piece needs its own search.', 's runs from 1 to n.', 'Starting only from city 1 would miss loops in other pieces.', 'Covering every component of a graph.'),
      N(28, 'Checks whether city s has not been visited yet.', 'Cities in pieces already searched must not start a new search.', 'tin[s] === 0 means unvisited.', 'Calling dfs anyway would restart times and corrupt the low-links.', 'Starting one search per component.'),
      N(29, 'Searches the piece containing s.', 'Every road in that piece gets judged.', 'Starts with via = -1, since s was not reached by any road.', 'Passing 0 would wrongly treat road 0 as the arrival road.', 'Launching depth-first search from a root.'),
      N(32, 'Finds the first road, in input order, that is not a bridge.', 'That road lies on a loop, and the fixed answer starts with it.', 'indexOf(false) returns its index, or -1 if every road is a bridge.', 'Scanning with a loop does the same in more lines.', 'Picking a cycle edge after bridge finding.'),
      N(33, 'Checks whether every road is a bridge.', 'Then the map has no loop at all.', 'indexOf gives -1 when no false entry exists, including when there are no roads.', 'Checking edges.length >= n is not enough: a piece can be a tree while another has extra roads.', 'Detecting a forest.'),
      N(34, 'Returns an empty list: no round trip exists.', 'A map with no loop cannot return to a city without reusing a road.', 'The agreed "impossible" answer.', 'Returning null would need a second type check by the caller.', 'The failure answer.'),
      N(36, 'Names the chosen road\'s ends a and b.', 'The trip starts at a and crosses to b first.', 'Array destructuring of edges[e].', 'Reading edges[e][0] everywhere would be harder to follow.', 'Unpacking an edge.'),
      N(37, 'Marks every city as not yet reached for the second search.', 'The way back from b to a must be a shortest way avoiding road e.', 'n + 1 entries of -1.', 'Reusing tin would mix depth-first times with distances.', 'Initialising a breadth-first search.'),
      N(38, 'Puts a at distance 0.', 'Distances are measured from a, the end of the way back.', 'One assignment into the distance array.', 'Measuring from b would fix ties from the other end.', 'Seeding a breadth-first search.'),
      N(39, 'Starts the queue with a.', 'Cities are explored nearest first.', 'An array used as a queue with a moving front q.', 'shift() would cost O(length) per removal.', 'A queue for breadth-first search.'),
      N(40, 'Takes the next city from the front of the queue.', 'Each reached city has its roads explored once.', 'q moves forward through the array.', 'A while loop with shift() is shorter to read but slower.', 'The main loop of a breadth-first search.'),
      N(41, 'Looks at each road k from that city to w.', 'Neighbours one road further away are found here.', 'Destructures each stored [w, k] pair.', 'Neighbour order does not change distances, so no sort is needed.', 'Expanding a node in breadth-first search.'),
      N(42, 'Checks the road is not the chosen one and w is unreached.', 'The way back may not use road a–b, and each city is reached once.', 'Both tests joined with &&.', 'Building a second map without road e costs another O(n + m).', 'Excluding one edge during a search.'),
      N(43, 'Sets w\'s distance to one more than the current city\'s.', 'w is one road further from a.', 'Reads dist of queue[q] and adds 1.', 'Storing a parent would fix a different tie-break.', 'Recording BFS layers.'),
      N(44, 'Adds w to the back of the queue.', 'Its roads still need exploring.', 'push appends to the array.', 'Exploring w at once would be depth-first instead.', 'Scheduling a node in breadth-first order.'),
      N(48, 'Starts the trip with a and then b.', 'The trip crosses road a–b first.', 'A new two-city array.', 'Building the way back first and reversing works too.', 'Recording a path.'),
      N(49, 'Stands at b, where the way back begins.', 'The rest of the trip walks from b to a.', 'cur holds the current city.', 'Walking from a would need the distances measured from b.', 'Starting a path reconstruction.'),
      N(50, 'Keeps walking until the trip is back at a.', 'The round trip must end at its start.', 'Tested before each step.', 'Counting dist[b] steps stops at the same moment.', 'Walking down distance layers.'),
      N(51, 'Moves to the lowest-numbered neighbour one road closer to a, not via road a–b.', 'Each step must drop the distance by 1; the lowest number fixes one answer.', 'Filters [w, k] pairs, keeps the city numbers, and takes Math.min.', 'Parent links from the search would give a valid but different trip.', 'Rebuilding a shortest path with a tie-break.'),
      N(52, 'Adds the new city to the trip.', 'The trip lists cities in visiting order.', 'push appends; the final push adds a.', 'Appending a after the loop would need an earlier stop.', 'Extending a reconstructed path.'),
      N(54, 'Returns the round trip [a, b, …, a].', 'It uses at least three different cities and no road twice in a row.', 'The finished array.', 'Returning only its length would lose the route.', 'The success answer.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'The bridge search and the breadth-first search each touch every city and road a constant number of times; the map and arrays hold O(n + m) values.' },
  },
  teaching: {
    statement: 'A country has n cities numbered 1 to n joined by two-way roads, at most one road between any two cities. Find a round trip: start in some city, visit at least two other different cities, and come back to the start without using the same road twice in a row. Return the cities in visiting order with the start at both ends, or an empty list if no round trip exists. Many trips can be valid; Odyssey fixes one so answers can be compared: take the first listed road a–b that lies on a loop, start at a, cross to b, then return to a by a shortest way that avoids road a–b, at each city stepping to the lowest-numbered city that keeps the way shortest.',
    inputFormat: 'n: the number of cities. edges: one road per line as "u v" (two different cities).',
    outputFormat: 'The trip as a list [a, b, …, a], or [] when there is none.',
    intuition: 'A round trip exists exactly when some road lies on a loop, that is, when it is not a bridge. Removing such a road a–b still leaves a way from b back to a, and that way plus the road is the loop.',
    bruteForce: 'For each road in order, remove it and run a breadth-first search from a; the first road whose ends stay connected gives the trip. O(m · (n + m)) time.',
    optimal: 'One depth-first search with entry times and low-links marks all bridges in O(n + m); take the first non-bridge road and run one breadth-first search for the way back. O(n + m) time and memory.',
    edgeCases: ['A single city with no roads: no trip, answer [].', 'A tree or a set of trees (every road a bridge): answer [].', 'A disconnected map whose loop is in a later piece: the search must start from every city.', 'No roads at all: the bridge array is empty and the answer is [].'],
    mistakes: ['Treating the road you arrived by as a loop: in an undirected search, skip only that one road.', 'Starting the search from city 1 only and missing loops in other pieces.', 'Returning a two-city "trip" a → b → a, which reuses the same road at once.'],
    hints: ['When is there no round trip at all? Think about trees.', 'If road a–b is on a loop, what is left when you remove it?', 'How can one depth-first search tell, for every road, whether a loop passes through it?'],
    interview: 'Ask whether any valid trip is accepted (usually yes; here one is fixed for checking). The common accepted answer is one DFS that stops at the first back edge and follows parent links; explain why the parent edge must be skipped, and mention bridges as the general tool.',
  },
  examples: [
    { name: 'A loop with a tail', raw: { n: '4', edges: '4 1\n1 2\n2 3\n3 1' }, why: 'Road 4–1 is a bridge and is skipped; road 1–2 is on the triangle, so the trip is 1 → 2 → 3 → 1.' },
    { name: 'A tie on the way back', raw: { n: '5', edges: '1 2\n2 3\n3 4\n4 1\n2 5\n5 4' }, why: 'Without road 1–2, city 2 can return through 3 or 5 equally fast; the lower number, 3, is taken.' },
    { name: 'A tree: no trip', raw: { n: '4', edges: '1 2\n2 3\n3 4' }, why: 'Every road is a bridge, so the answer is [].' },
    { name: 'One city, no roads', raw: { n: '1', edges: '' }, why: 'The smallest input: no roads, so no trip.' },
    { name: 'Loop in a second piece', raw: { n: '6', edges: '1 2\n4 5\n5 6\n6 4' }, why: 'The map is disconnected; the loop 4 → 5 → 6 → 4 is only found by searching every piece.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 5, MAX_N) : randInt(rand, 1, 4);
    const pairs: Road[] = [];
    for (let u = 1; u <= n; u++) for (let w = u + 1; w <= n; w++) pairs.push([u, w]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as Road;
      pairs[i] = pairs[j] as Road;
      pairs[j] = t;
    }
    const m = randInt(rand, 0, Math.min(MAX_M, pairs.length, rand() < 0.5 ? n : MAX_M));
    const chosen = pairs.slice(0, m).map(([u, w]): string => (rand() < 0.5 ? `${S(u)} ${S(w)}` : `${S(w)} ${S(u)}`));
    return { n: S(n), edges: chosen.join('\n') };
  },
});
