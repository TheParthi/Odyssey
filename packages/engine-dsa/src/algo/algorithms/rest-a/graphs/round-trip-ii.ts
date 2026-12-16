import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Flight = [number, number];

interface In {
  readonly n: number;
  readonly flights: Flight[];
}

const header = solveNote(
  'returns a round trip [a, b, …, a] along one-way flights, or [] when no city can be left and returned to',
  'n, the number of cities (numbered 1 to n), and flights, the one-way flights as [from, to] pairs',
  'A plain function over adjacency lists; the flight map is never changed.',
  'Finding a dependency cycle (a deadlock, a circular import) and showing one concrete loop.',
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
  let dist: Array<number | null> = Array.from({ length: n + 1 }, (): number | null => null);
  let frontier: string[] = [];
  let frontierLabel = 'nothing waiting yet';
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  if (Array.isArray(v['dist'])) {
    dist = (v['dist'] as unknown[]).map((d): number | null => (typeof d === 'number' && d >= 0 ? d : null));
    const queue = nums(v['queue']);
    const q = typeof v['q'] === 'number' ? v['q'] : 0;
    frontier = queue.slice(q).map(S);
    frontierLabel = 'queue of the backward search (dist = flights needed to get back to a)';
    current = typeof v['cur'] === 'number' ? v['cur'] : typeof queue[q] === 'number' ? (queue[q] ?? null) : null;
    if (typeof v['a'] === 'number' && typeof v['b'] === 'number') edge = [v['a'], v['b']];
  } else if (Array.isArray(v['tin'])) {
    dist = (v['tin'] as unknown[]).map((d): number | null => (typeof d === 'number' && d > 0 ? d : null));
    frontier = nums(v['stack']).map(S);
    frontierLabel = 'Tarjan stack: cities visited but not yet given a group (dist = visit time tin)';
    current = typeof v['u'] === 'number' ? v['u'] : null;
    if (current !== null && typeof v['v'] === 'number') edge = [current, v['v']];
  } else if (typeof v['u'] === 'number' && typeof v['v'] === 'number') {
    edge = [v['u'], v['v']];
  }
  dist[0] = null;
  const trip = nums(v['trip']);
  const treeEdges: Array<readonly [number, number]> = trip.slice(1).map((c, k): readonly [number, number] => [trip[k] ?? 0, c]);
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.flights.map(([x, y]) => ({ u: x, v: y, w: 1 })),
    directed: true,
    current,
    settled: trip,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges,
  };
}

export const roundTripIi = problem<In, number[]>({
  id: 'round-trip-ii',
  title: 'Round Trip II',
  source: restCredit(1268, 'Round Trip II', [
    tufPage('round-trip-ii', 'Round Trip II'),
    page('CSES Problem Set 1678 "Round Trip II" (similar problem)', 'https://cses.fi/problemset/task/1678', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1268'],
  fields: [
    { name: 'n', label: 'Cities n', hint: `A whole number from 1 to ${S(MAX_N)}. Cities are numbered 1 to n.` },
    { name: 'flights', label: 'One-way flights', hint: `One flight per line as "from to": two different cities from 1 to n. 0 to ${S(MAX_M)} flights, none listed twice.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} cities and 0–${S(MAX_M)} one-way flights, none from a city to itself and none repeated. (The original allows 10⁵ cities and 2 · 10⁵ flights.) Many round trips can be valid; Odyssey fixes one, described in the statement, so answers can be compared.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const ls = lines(raw['flights']);
    if (ls.length > MAX_M) return err('flights', `${S(ls.length)} flights is over the limit of ${S(MAX_M)}.`);
    const flights: Flight[] = [];
    const seen = new Set<string>();
    for (const [i, line] of ls.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('flights', `Line ${S(i + 1)} ("${line}") should be "from to": two whole numbers.`);
      const a = Number(parts[0]);
      const b = Number(parts[1]);
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('flights', `Line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (a === b) return err('flights', `Line ${S(i + 1)}: a flight must go to a different city.`);
      const key = `${S(a)} ${S(b)}`;
      if (seen.has(key)) return err('flights', `Line ${S(i + 1)}: the flight ${key} is listed twice.`);
      seen.add(key);
      flights.push([a, b]);
    }
    return { ok: true, input: { n: n.input, flights } };
  },
  oracle({ n, flights }) {
    const INF = 1000;
    const D: number[][] = Array.from({ length: n + 1 }, (_, i): number[] => Array.from({ length: n + 1 }, (_2, j): number => (i === j ? 0 : INF)));
    for (const [x, y] of flights) (D[x] as number[])[y] = 1;
    for (let m = 1; m <= n; m++) {
      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= n; j++) {
          const via = (D[i]?.[m] ?? INF) + (D[m]?.[j] ?? INF);
          if (via < (D[i]?.[j] ?? INF)) (D[i] as number[])[j] = via;
        }
      }
    }
    for (const [a, b] of flights) {
      if ((D[b]?.[a] ?? INF) >= INF) continue;
      const toA = (c: number): number => D[c]?.[a] ?? INF;
      const trip: number[] = [a, b];
      let at = b;
      while (at !== a) {
        let pick = INF;
        for (let w = 1; w <= n; w++) {
          if (D[at]?.[w] === 1 && toA(w) === toA(at) - 1) {
            pick = w;
            break;
          }
        }
        trip.push(pick);
        at = pick;
      }
      return trip;
    }
    return [];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Test each flight with a backward search',
    idea: 'Take the flights in the order given. For flight a → b, search backwards from a (over reversed flights) to learn how many flights each city needs to get back to a. If b can get back, flight a → b plus the shortest way from b to a is a round trip. Each test is a fresh search, so the work is flights × (cities + flights).',
    watch: ['u', 'v', 'a', 'b', 'dist', 'queue', 'q', 'w', 'trip', 'cur'],
    listing: `function solve({ n, flights }) {
  const back = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of flights) {
    back[v].push(u);
  }
  for (const [a, b] of flights) {
    const dist = new Array(n + 1).fill(-1);
    dist[a] = 0;
    const queue = [a];
    for (let q = 0; q < queue.length; q++) {
      for (const w of back[queue[q]]) {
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
        cur = Math.min(...flights.filter(([x, y]) => x === cur && dist[y] === dist[cur] - 1).map(([, y]) => y));
        trip.push(cur);
      }
      return trip;
    }
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Makes, for every city, the list of cities with a flight into it.', 'Searching backwards from a tells how far every city is from getting back to a.', 'Index 0 is unused, so city k sits at index k.', 'Running a forward search from every city would also work but costs more.', 'Building a reversed adjacency list.'),
      N(3, 'Reads the flights one at a time.', 'Each flight u → v is stored in reverse.', 'Destructuring splits each pair into u and v.', 'An index loop over flights reads the same pairs.', 'Loading a directed graph.'),
      N(4, 'Records that u flies into v.', 'Walking these lists goes against the flights, from a destination back to its sources.', 'push adds u to back[v].', 'Storing forward lists would measure distance from a instead of to a.', 'Storing a reversed edge.'),
      N(6, 'Tests the flights in the order given.', 'The trip uses the first listed flight that lies on some loop.', 'Each pass names the flight a → b.', 'Testing cities instead of flights finds a loop but not this fixed one.', 'Trying candidates in a fixed order.'),
      N(7, 'Marks every city as "cannot get back to a yet".', 'A fresh search is needed for every flight tested.', '-1 means unknown; real distances are 0 or more.', 'Reusing one array without clearing it would mix searches.', 'Initialising a breadth-first search.'),
      N(8, 'a is 0 flights away from itself.', 'The backward search starts at a.', 'dist[a] = 0 seeds the distances.', 'Starting the search at b and looking for a would need a forward search instead.', 'Seeding a breadth-first search.'),
      N(9, 'Starts the queue with a.', 'Cities are expanded in order of their distance to a.', 'An array with an index q acts as the queue.', 'queue.shift() also works but costs O(n) per call.', 'An array used as a queue.'),
      N(10, 'Takes the waiting cities one by one.', 'Each city expands to the cities that fly into it.', 'q moves along the queue while new cities join at the back.', 'Depth-first search would find whether b gets back, but not the shortest way.', 'Driving a breadth-first search.'),
      N(11, 'Looks at every city w with a flight into queue[q].', 'From w, one flight reaches queue[q], which is already close to a.', 'w walks through back[queue[q]].', 'Scanning all flights here would cost O(m) per city.', 'Expanding a BFS node.'),
      N(12, 'Checks whether w has no distance yet.', 'The first time a BFS reaches a city is along a shortest way.', 'dist[w] === -1 means w is new.', 'Overwriting later distances would make them longer, not shorter.', 'Visiting each vertex once in BFS.'),
      N(13, 'Sets w\'s distance to one more than queue[q]\'s.', 'w needs one flight to reach queue[q], then the rest of the way to a.', 'dist[w] = dist[queue[q]] + 1.', 'Storing a parent instead would rebuild some shortest way, not the smallest one.', 'BFS distance labelling.'),
      N(14, 'Puts w in the queue.', 'Its own sources must be expanded later.', 'push appends w to the back.', 'A stack would break the distance order.', 'Breadth-first search.'),
      N(18, 'Checks whether b can get back to a.', 'Then flight a → b followed by the way back is a round trip.', 'dist[b] !== -1 means the backward search reached b.', 'b = a is impossible, since no flight goes to its own city.', 'Testing whether an edge lies on a cycle.'),
      N(19, 'Starts the trip with the flight a → b.', 'The trip leaves a by this flight.', 'An array of the cities in visiting order.', 'Starting with [b] and adding a at both ends later is the same.', 'Reconstructing a path.'),
      N(20, 'Puts the walker at b.', 'The way back to a starts there.', 'cur is the last city of the trip so far.', 'Reading the last element of trip each time would work too.', 'Reconstructing a path.'),
      N(21, 'Keeps flying until the trip is back at a.', 'The round trip is complete when it returns to its start.', 'Each pass lowers the distance by one, so it ends after dist[b] passes.', 'A for loop over dist[b] steps does the same.', 'Following BFS distances.'),
      N(22, 'Flies to the smallest city that is one flight closer to a.', 'The statement fixes the smallest choice so the answer is unique.', 'filter keeps flights out of cur into a city with distance dist[cur] - 1; Math.min picks the smallest.', 'Taking any such city gives a valid but different round trip.', 'Tie-breaking while rebuilding a shortest path.'),
      N(23, 'Adds that city to the trip.', 'It is the next city visited.', 'push appends cur.', 'Building the trip backwards would need a reverse.', 'Reconstructing a path.'),
      N(25, 'Returns the round trip, with a at both ends.', 'The first flight that lies on a loop has been found.', 'trip goes a, b, …, a.', 'Testing the remaining flights is unnecessary.', 'Stopping at the first success.'),
      N(28, 'Returns an empty list.', 'No flight lies on any loop, so no round trip exists.', 'Every flight was tested and failed.', 'Returning ["IMPOSSIBLE"] is a different convention.', 'Reporting that no answer exists.'),
    ],
    complexity: { time: 'O(m · (n + m))', space: 'O(n + m)', reason: 'Each of the m flights may need its own breadth-first search over n cities and m flights; the lists, queue and distances hold O(n + m) items.' },
  },
  optimal: {
    name: 'Strongly connected groups first, then one search',
    idea: 'A flight a → b lies on a loop exactly when a and b are in the same strongly connected group (each can reach the other). Tarjan\'s depth-first search labels every group in O(n + m). The first flight inside a group is the one the brute force would find, so one backward search from a then gives the same round trip.',
    watch: ['u', 'v', 'tin', 'low', 'comp', 'stack', 'timer', 'x', 's', 'e', 'a', 'b', 'dist', 'queue', 'q', 'w', 'trip', 'cur'],
    listing: `function solve({ n, flights }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  const back = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of flights) {
    adj[u].push(v);
    back[v].push(u);
  }
  const tin = new Array(n + 1).fill(0);
  const low = new Array(n + 1).fill(0);
  const comp = new Array(n + 1).fill(0);
  const stack = [];
  let timer = 0;
  function dfs(u) {
    timer += 1;
    tin[u] = timer;
    low[u] = timer;
    stack.push(u);
    for (const v of adj[u]) {
      if (tin[v] === 0) {
        dfs(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (comp[v] === 0) {
        low[u] = Math.min(low[u], tin[v]);
      }
    }
    if (low[u] === tin[u]) {
      let x = 0;
      while (x !== u) {
        x = stack.pop();
        comp[x] = u;
      }
    }
  }
  for (let s = 1; s <= n; s++) {
    if (tin[s] === 0) {
      dfs(s);
    }
  }
  const e = flights.findIndex(([u, v]) => comp[u] === comp[v]);
  if (e === -1) {
    return [];
  }
  const [a, b] = flights[e];
  const dist = new Array(n + 1).fill(-1);
  dist[a] = 0;
  const queue = [a];
  for (let q = 0; q < queue.length; q++) {
    for (const w of back[queue[q]]) {
      if (dist[w] === -1) {
        dist[w] = dist[queue[q]] + 1;
        queue.push(w);
      }
    }
  }
  const trip = [a, b];
  let cur = b;
  while (cur !== a) {
    cur = Math.min(...adj[cur].filter((w) => dist[w] === dist[cur] - 1));
    trip.push(cur);
  }
  return trip;
}`,
    notes: [
      header,
      N(2, 'Makes the list of destinations for every city.', 'Tarjan\'s search and the final walk follow the flights forward.', 'Index 0 is unused, so city k sits at index k.', 'An adjacency matrix would cost n² memory for few flights.', 'Building an adjacency list.'),
      N(3, 'Makes, for every city, the list of cities flying into it.', 'The backward search needs to walk against the flights.', 'Index 0 is unused, so city k sits at index k.', 'A forward search from b to a would also work, then rebuilt from a parent array.', 'Building a reversed adjacency list.'),
      N(4, 'Reads the flights one at a time.', 'Each flight is stored in both directions\' lists.', 'Destructuring splits each pair into u and v.', 'An index loop over flights reads the same pairs.', 'Loading a directed graph.'),
      N(5, 'Records the flight u → v forward.', 'Depth-first search walks along flights.', 'push adds v to adj[u].', 'Sorting the lists is not needed: the walk takes a minimum itself.', 'Storing a directed edge.'),
      N(6, 'Records the same flight backwards.', 'The backward search asks who flies into a city.', 'push adds u to back[v].', 'Rebuilding this list later would read the flights twice.', 'Storing a reversed edge.'),
      N(8, 'Makes the visit-time array, 0 meaning "not visited".', 'tin[u] says when the search first entered u.', 'Real times start at 1.', 'A separate visited array would duplicate this.', 'Depth-first search with timestamps.'),
      N(9, 'Makes the low-link array.', 'low[u] is the earliest visit time u\'s part of the search can climb back to.', 'If low[u] equals tin[u], u heads a strongly connected group.', 'Kosaraju\'s two-pass method finds the same groups without low-links.', 'Tarjan\'s strongly connected components.'),
      N(10, 'Makes the group label of every city, 0 meaning "none yet".', 'Two cities with the same label can reach each other.', 'A finished group is labelled by its head city.', 'Group numbers 1, 2, 3 … would work equally.', 'Labelling components.'),
      N(11, 'Makes the stack of visited cities without a group yet.', 'When a group\'s head finishes, its cities are on top of this stack.', 'A plain array used with push and pop.', 'The recursion stack alone does not keep finished cities still waiting for a group.', 'Tarjan\'s strongly connected components.'),
      N(12, 'Starts the visit clock at 0.', 'Each new city gets the next time.', 'timer grows by one per visit.', 'Using the stack length would repeat numbers after pops.', 'Timestamps in DFS.'),
      N(13, 'Enters dfs: visit city u and everything reachable from it.', 'The search builds visit times and low-links bottom-up.', 'It calls itself for unvisited destinations.', 'An explicit stack avoids deep recursion for 10^5 cities.', 'Recursive depth-first search.'),
      N(14, 'Advances the clock.', 'u is visited now and needs a fresh time.', 'timer goes up by one.', 'Starting at 1 keeps 0 free to mean "not visited".', 'Timestamps in DFS.'),
      N(15, 'Records u\'s visit time.', 'Other cities compare their low-links with it.', 'tin[u] is set to the current timer value.', 'Skipping tin would leave nothing to compare against.', 'Timestamps in DFS.'),
      N(16, 'Starts u\'s low-link at its own time.', 'Until a way back to an earlier city is found, u can only reach itself.', 'low[u] is set to the current timer value.', 'Starting at infinity would break the head test.', 'Tarjan\'s strongly connected components.'),
      N(17, 'Pushes u on the group stack.', 'u waits there until its group is complete.', 'push appends u to the top of the stack.', 'Pushing only at the end would lose the order.', 'Tarjan\'s strongly connected components.'),
      N(18, 'Goes through every flight leaving u.', 'Each may lead to a new city or back into the current group.', 'v walks through adj[u].', 'Order does not change the groups found.', 'Exploring edges in DFS.'),
      N(19, 'Checks whether v has not been visited.', 'Then v is explored first, as part of u\'s search.', 'tin[v] === 0 means v is new.', 'Testing comp first would mix up new and finished cities.', 'Tree edges in DFS.'),
      N(20, 'Explores v and everything reachable from it.', 'Its low-link tells whether v can climb back above u.', 'The recursive call returns once v and everything below it are done.', 'An explicit stack would need to resume this loop afterwards.', 'Recursive depth-first search.'),
      N(21, 'Lets u climb as high as v can.', 'Whatever v reaches, u reaches through v.', 'low[u] = Math.min(low[u], low[v]).', 'Using tin[v] here would miss v\'s deeper ways back.', 'Propagating low-links.'),
      N(22, 'Otherwise checks whether v is visited but still without a group.', 'Such a v is on the stack, so it is in the current search path\'s group area and u can reach back to it.', 'comp[v] === 0 means v is still waiting on the stack.', 'Counting finished groups here would merge separate groups.', 'Back edges in Tarjan\'s algorithm.'),
      N(23, 'Lets u climb to v\'s visit time.', 'The flight u → v reaches a city visited earlier and still open.', 'low[u] = Math.min(low[u], tin[v]).', 'Using low[v] also gives correct groups.', 'Back edges in Tarjan\'s algorithm.'),
      N(26, 'Checks whether u is the head of a group.', 'Nothing below u climbs above it, so u and the cities above it on the stack form one group.', 'low[u] === tin[u].', 'Checking for each city separately afterwards would be slower.', 'Closing a strongly connected component.'),
      N(27, 'Prepares to pop the group.', 'x will hold each city taken off the stack.', '0 is no city, so the loop runs at least once.', 'A do…while would avoid the dummy value, but the engine forbids it.', 'Popping a component.'),
      N(28, 'Pops until u itself comes off.', 'All cities pushed after u belong to u\'s group.', 'x !== u keeps going.', 'Splicing the stack at u\'s position does the same in one call.', 'Popping a component.'),
      N(29, 'Takes the top city off the stack.', 'It belongs to u\'s group.', 'stack.pop() removes and returns it.', 'Reading without popping would label it twice.', 'Popping a component.'),
      N(30, 'Labels x with its group, named after u.', 'Cities with the same label can reach each other.', 'comp[x] is set to u, the head city.', 'A counter of groups would give labels 1, 2, … instead.', 'Labelling components.'),
      N(34, 'Starts a search from every city.', 'Some cities are not reachable from city 1.', 's runs from 1 to n.', 'Searching only from city 1 would miss loops elsewhere.', 'Covering every part of a graph.'),
      N(35, 'Checks whether s is still unvisited.', 'A visited city already has its group.', 'tin[s] === 0 means not visited.', 'Searching again from a visited city would push it twice.', 'Covering every part of a graph.'),
      N(36, 'Searches from s.', 'Every group reachable from s gets labelled.', 'dfs(s) runs Tarjan from s.', 'Kosaraju would need a second pass over reversed flights.', 'Covering every part of a graph.'),
      N(39, 'Finds the first flight whose two ends share a group.', 'Such a flight lies on a loop, and the first one is the brute force\'s choice.', 'findIndex returns its position, or -1.', 'Testing flights with fresh searches is the brute force.', 'Using components to test edges in O(1).'),
      N(40, 'Checks whether no flight lies on a loop.', 'Then the flight map has no round trip.', 'e === -1 means findIndex found nothing.', 'Every group having one city says the same.', 'Handling the "impossible" case.'),
      N(41, 'Returns an empty list.', 'No round trip exists.', 'An empty array literal.', 'Returning ["IMPOSSIBLE"] is a different convention.', 'Reporting that no answer exists.'),
      N(43, 'Names the chosen flight a → b.', 'The trip starts by taking it.', 'Destructuring the pair at index e.', 'Reading flights[e][0] each time would be noisier.', 'Unpacking a chosen candidate.'),
      N(44, 'Marks every city as "cannot get back to a yet".', 'The backward search measures distances to a.', '-1 means unknown.', 'Infinity works as well.', 'Initialising a breadth-first search.'),
      N(45, 'a is 0 flights away from itself.', 'The backward search starts at a.', 'dist[a] is set to 0 before the search.', 'Starting forward from b would give distances from b instead.', 'Seeding a breadth-first search.'),
      N(46, 'Starts the queue with a.', 'Cities are expanded in order of their distance to a.', 'An array with an index q acts as the queue.', 'queue.shift() costs O(n) per call.', 'An array used as a queue.'),
      N(47, 'Takes the waiting cities one by one.', 'Each expands to the cities that fly into it.', 'q walks along the growing queue.', 'One search is enough now, unlike the brute force.', 'Driving a breadth-first search.'),
      N(48, 'Looks at every city w with a flight into queue[q].', 'w is one flight further from a than queue[q].', 'w walks through back[queue[q]].', 'Scanning all flights would cost O(m) per city.', 'Expanding a BFS node.'),
      N(49, 'Checks whether w has no distance yet.', 'The first time BFS reaches a city is along a shortest way.', 'dist[w] === -1 means w is new.', 'Overwriting would only lengthen distances.', 'Visiting each vertex once in BFS.'),
      N(50, 'Sets w\'s distance to one more than queue[q]\'s.', 'w reaches a through queue[q] with one more flight.', 'dist[w] = dist[queue[q]] + 1.', 'Storing parents would rebuild some shortest way, not the smallest one.', 'BFS distance labelling.'),
      N(51, 'Puts w in the queue.', 'Its own sources must be expanded later.', 'push appends w to the back of the queue.', 'A stack would break the distance order.', 'Breadth-first search.'),
      N(55, 'Starts the trip with the flight a → b.', 'The trip leaves a by this flight.', 'An array of the cities in visiting order.', 'Starting with [b] and adding a at both ends later is the same.', 'Reconstructing a path.'),
      N(56, 'Puts the walker at b.', 'The way back to a starts there; b is in a\'s group, so it can get back.', 'cur is the last city so far.', 'Reading the last element of trip each time would work too.', 'Reconstructing a path.'),
      N(57, 'Keeps flying until the trip is back at a.', 'The round trip is complete when it returns to its start.', 'Each pass lowers the distance by one.', 'A for loop over dist[b] steps does the same.', 'Following BFS distances.'),
      N(58, 'Flies to the smallest city one flight closer to a.', 'The statement fixes the smallest choice so the answer is unique.', 'filter keeps destinations of cur with distance dist[cur] - 1; Math.min picks the smallest.', 'Any such city gives a valid but different round trip.', 'Tie-breaking while rebuilding a shortest path.'),
      N(59, 'Adds that city to the trip.', 'It is the next city visited.', 'push appends cur.', 'Building the trip backwards would need a reverse.', 'Reconstructing a path.'),
      N(61, 'Returns the round trip, with a at both ends.', 'The walk has come back to a.', 'trip goes a, b, …, a.', 'Returning only its length answers a different question.', 'Finishing a reconstruction.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Tarjan\'s search, the scan for the first flight inside a group, the backward search and the walk each touch every city and flight a constant number of times.' },
  },
  teaching: {
    statement: 'There are n cities numbered 1 to n and a list of one-way flights, no flight going from a city to itself. Find a round trip: start in some city, fly to at least one other city, and come back to the start, without visiting any city twice on the way. Return the cities in visiting order with the start at both ends, or an empty list if no round trip exists. Many trips can be valid; Odyssey fixes one so answers can be compared: take the first listed flight a → b from which b can fly back to a, take it, then return to a by a way with the fewest flights, at each city flying to the lowest-numbered city that keeps the way shortest.',
    inputFormat: 'n: the number of cities. flights: one "from to" pair per line for a one-way flight.',
    outputFormat: 'The round trip as a list of cities starting and ending with the same city, or [] if there is none.',
    intuition: 'A flight lies on a loop exactly when its destination can fly back to its origin, which means both cities sit in the same strongly connected group. Finding the groups once tells, for every flight at the same time, whether it lies on a loop. A shortest way back from the destination then closes the trip without repeating any city.',
    bruteForce: 'For each flight in order, run a fresh backward search from its origin and stop at the first flight whose destination can get back: O(m · (n + m)).',
    optimal: 'Tarjan\'s strongly connected components in O(n + m) pick the same first flight in one pass; one backward BFS and a smallest-next walk build the trip: O(n + m) in total.',
    edgeCases: [
      'n = 1: no flight is possible, so the answer is [].',
      'A network with no loop (a DAG): the answer is [].',
      'Two cities flying to each other: the trip is [a, b, a].',
      'With 10^5 cities and 2 · 10^5 flights, a search per flight is far too slow; one linear pass is needed, and recursion depth may need an explicit stack.',
    ],
    mistakes: [
      'Using the undirected rule "a visited neighbour means a loop": in a one-way network, reaching an already finished city is not a loop.',
      'Forgetting to search from every city, missing a loop not reachable from city 1.',
      'Printing the loop without repeating the start city at the end.',
    ],
    hints: [
      'In a one-way network, when does a flight a → b lie on a loop?',
      'Can you find, for all flights at once, which pairs of cities can reach each other?',
      'Once you know a flight lies on a loop, how do you get back from b to a without repeating a city?',
    ],
    interview: 'The classic answer is a depth-first search with three colours: meeting a city that is still on the current path closes a loop, which is then read off parent links. Here, to fix one answer, groups are found with Tarjan and the trip is rebuilt with a BFS. Both are O(n + m); mention the recursion-depth limit for 10^5 cities.',
  },
  examples: [
    { name: 'A loop behind a tail', raw: { n: '5', flights: '1 2\n2 3\n3 4\n4 2\n2 5' }, why: 'Flight 1 → 2 is on no loop, since nothing flies back to 1; flight 2 → 3 is, so the trip is 2 → 3 → 4 → 2.' },
    { name: 'No loop at all', raw: { n: '4', flights: '1 2\n2 3\n1 3\n3 4' }, why: 'Every flight points "forward", so no city can be left and returned to: [].' },
    { name: 'A tie on the way back', raw: { n: '4', flights: '1 2\n2 4\n4 1\n2 3\n3 1' }, why: 'From 2, both 3 and 4 fly straight back to 1; the lower number, 3, is chosen: [1, 2, 3, 1].' },
    { name: 'One city', raw: { n: '1', flights: '' }, why: 'The smallest input: no flights, so no round trip.' },
    { name: 'Two cities back and forth', raw: { n: '3', flights: '3 1\n1 2\n2 1' }, why: 'Flight 3 → 1 is not on a loop; 1 → 2 is, with 2 → 1 straight back: [1, 2, 1].' },
  ],
  generate(rand) {
    const big = rand() < 0.2;
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, big ? MAX_N : 4);
    const forwardOnly = rand() < 0.3;
    const cap = forwardOnly ? (n * (n - 1)) / 2 : n * (n - 1);
    const m = randInt(rand, 0, Math.min(big ? MAX_M : 5, cap));
    const seen = new Set<string>();
    const out: string[] = [];
    while (out.length < m) {
      let a = randInt(rand, 1, n);
      let b = randInt(rand, 1, n);
      if (a === b) continue;
      if (forwardOnly && a > b) {
        const t = a;
        a = b;
        b = t;
      }
      const key = `${S(a)} ${S(b)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
    return { n: S(n), flights: out.join('\n') };
  },
});
