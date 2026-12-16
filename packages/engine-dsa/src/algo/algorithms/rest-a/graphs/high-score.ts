import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

type Tunnel = [number, number, number];

interface In {
  readonly n: number;
  readonly tunnels: Tunnel[];
}

const header = solveNote(
  'returns the highest score a route from room 1 to room n can collect, or -1 when a gaining loop makes the score unlimited',
  'n and tunnels',
  'A plain function; the helper searches are nested functions so they can share the tables.',
  'Finding the most profitable route through a network of trades, or spotting an arbitrage loop.',
);

const BIG = 1_000_000_000;

function parseTunnels(raw: string | undefined, field: string, n: number): Parsed<Tunnel[]> {
  const ls = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (ls.length === 0) return err(field, 'Type 1 to 8 tunnels, one per line, as "from to score".');
  if (ls.length > 8) return err(field, `${S(ls.length)} tunnels given; at most 8 are allowed.`);
  const out: Tunnel[] = [];
  for (const [k, l] of ls.entries()) {
    const m = /^(\d+)[\s,]+(\d+)[\s,]+(-?\d+)$/.exec(l);
    if (m === null) return err(field, `Line ${S(k + 1)} "${l}" is not "from to score" (two room numbers and a whole number).`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u < 1 || u > n || v < 1 || v > n) return err(field, `Line ${S(k + 1)}: rooms must be numbered from 1 to ${S(n)}.`);
    if (Math.abs(w) > BIG) return err(field, `Line ${S(k + 1)}: the score ${S(w)} is outside -1000000000 to 1000000000.`);
    out.push([u, v, w]);
  }
  const seen = new Set<number>([1]);
  const stack: number[] = [1];
  while (stack.length > 0) {
    const x = stack.pop() ?? 1;
    for (const [u, v] of out) if (u === x && !seen.has(v)) {
      seen.add(v);
      stack.push(v);
    }
  }
  if (!seen.has(n)) return err(field, `Room ${S(n)} cannot be reached from room 1 through these tunnels; the problem promises it can.`);
  return { ok: true, input: out };
}

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const fix = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const dist: Array<number | null> = Array.isArray(v['dist']) ? (v['dist'] as unknown[]).map(fix) : Array.from({ length: n + 1 }, () => null);
  dist[0] = null;
  const flags = Array.isArray(v['used']) ? (v['used'] as unknown[]) : Array.isArray(v['toEnd']) ? (v['toEnd'] as unknown[]) : [];
  const settled = flags.flatMap((x, k) => (x === true && k > 0 ? [k] : []));
  const u = typeof v['u'] === 'number' ? v['u'] : null;
  const to = typeof v['v'] === 'number' ? v['v'] : null;
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.tunnels.map(([a, b, w]) => ({ u: a, v: b, w })),
    directed: true,
    current: u,
    settled,
    frontier: [],
    frontierLabel: 'room 0 does not exist; rooms are numbered from 1',
    dist,
    edge: u !== null && to !== null ? [u, to] : null,
    treeEdges: [],
  };
}

export const highScore = problem<In, number>({
  id: 'high-score',
  title: 'High Score',
  source: restCredit(1153, 'High Score', [
    page('TakeUForward practice page: "High Score"', 'https://takeuforward.org/practice/dsa/high-score'),
    page('CSES 1673 "High Score" (a similar task)', 'https://cses.fi/problemset/task/1673', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1153'],
  fields: [
    { name: 'n', label: 'Rooms n', hint: 'A whole number from 1 to 5. Rooms are numbered 1 to n; you start in room 1 and finish in room n.' },
    { name: 'tunnels', label: 'Tunnels', hint: 'One tunnel per line as "from to score": two rooms from 1 to n and a score from -1000000000 to 1000000000. 1 to 8 tunnels, one-way. Room n must be reachable from room 1.', multiline: true },
  ],
  limits: '1–5 rooms, 1–8 one-way tunnels, scores from -10⁹ to 10⁹. (The original allows 2500 rooms and 5000 tunnels; a small map keeps every route of the brute force watchable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 5);
    if (!n.ok) return n;
    const t = parseTunnels(raw['tunnels'], 'tunnels', n.input);
    if (!t.ok) return t;
    return { ok: true, input: { n: n.input, tunnels: t.input } };
  },
  oracle({ n, tunnels }) {
    const d: Array<Array<number | null>> = Array.from({ length: n + 1 }, (_, i): Array<number | null> => Array.from({ length: n + 1 }, (_, j): number | null => (i === j ? 0 : null)));
    for (const [u, v, w] of tunnels) {
      const row = d[u];
      if (row === undefined) continue;
      const cur = row[v] ?? null;
      row[v] = cur === null ? w : Math.max(cur, w);
    }
    for (let k = 1; k <= n; k++) {
      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= n; j++) {
          const ik = d[i]?.[k] ?? null;
          const kj = d[k]?.[j] ?? null;
          const ij = d[i]?.[j] ?? null;
          const row = d[i];
          if (ik !== null && kj !== null && row !== undefined && (ij === null || ik + kj > ij)) row[j] = ik + kj;
        }
      }
    }
    for (let k = 1; k <= n; k++) {
      const pos = (d[k]?.[k] ?? 0) > 0;
      if (pos && d[1]?.[k] !== null && d[k]?.[n] !== null) return -1;
    }
    return d[1]?.[n] ?? 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every simple route and every simple loop',
    idea: 'Without a gaining loop, repeating a loop never helps, so the best route is a simple one: try them all. Separately, find the rooms that are reachable from room 1 and lead to room n, and try every simple loop through them; one with a positive total means the score is unlimited.',
    watch: ['out', 'back', 'fromStart', 'toEnd', 'best', 'unbounded', 'used', 'u', 'v', 'w', 'score', 's'],
    listing: `function solve({ n, tunnels }) {
  const out = [];
  const back = [];
  for (let v = 0; v <= n; v++) {
    out.push([]);
    back.push([]);
  }
  for (const [u, v, w] of tunnels) {
    out[u].push([v, w]);
    back[v].push(u);
  }
  const fromStart = Array(n + 1).fill(false);
  const toEnd = Array(n + 1).fill(false);
  function forward(u) {
    fromStart[u] = true;
    for (const [v] of out[u]) {
      if (!fromStart[v]) {
        forward(v);
      }
    }
  }
  function backward(v) {
    toEnd[v] = true;
    for (const u of back[v]) {
      if (!toEnd[u]) {
        backward(u);
      }
    }
  }
  forward(1);
  backward(n);
  let best = null;
  let unbounded = false;
  const used = Array(n + 1).fill(false);
  function paths(u, score) {
    if (u === n) {
      best = best === null ? score : Math.max(best, score);
      return;
    }
    used[u] = true;
    for (const [v, w] of out[u]) {
      if (!used[v]) {
        paths(v, score + w);
      }
    }
    used[u] = false;
  }
  function cycles(s, u, score) {
    used[u] = true;
    for (const [v, w] of out[u]) {
      if (v === s && score + w > 0) {
        unbounded = true;
      }
      if (v > s && !used[v]) {
        cycles(s, v, score + w);
      }
    }
    used[u] = false;
  }
  paths(1, 0);
  for (let s = 1; s <= n; s++) {
    if (fromStart[s] && toEnd[s]) {
      cycles(s, s, 0);
    }
  }
  if (unbounded) {
    return -1;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the list of tunnels leaving each room.', 'The searches walk forward from a room and need its outgoing tunnels quickly.', 'out[u] will hold [to, score] pairs.', 'Scanning the whole tunnel list at every room would repeat the same work many times.', 'Building an adjacency list for a directed graph.'),
      N(3, 'Starts the list of tunnels entering each room.', 'Finding the rooms that lead to room n walks the tunnels backwards.', 'back[v] will hold the rooms with a tunnel into v.', 'Running a forward search from every room would also tell who reaches n, at more cost.', 'Building a reversed adjacency list.'),
      N(4, 'Makes one empty slot per room, 0 to n.', 'Rooms are numbered from 1, so index 0 stays unused and room k sits at index k.', 'v runs over every index.', 'Array.from with a callback would build both lists in one line each.', 'Preparing per-node lists.'),
      N(5, 'Adds an empty outgoing list for this room.', 'Every room needs a list even if no tunnel leaves it.', 'push appends a new empty array.', 'fill([]) would share one array between all rooms, a classic bug.', 'Preparing per-node lists.'),
      N(6, 'Adds an empty incoming list for this room.', 'Every room needs a list even if no tunnel enters it.', 'push appends a new empty array.', 'fill([]) would share one array between all rooms.', 'Preparing per-node lists.'),
      N(8, 'Takes each tunnel as from u, to v, with score w.', 'Every tunnel goes into both lists once.', 'Destructuring splits the triple.', 'Indexing t[0], t[1], t[2] is the same with less meaning.', 'Reading an edge list.'),
      N(9, 'Records the tunnel as leaving room u.', 'The route search follows it forwards and needs its score.', 'Pushes the pair [v, w] onto out[u].', 'Storing the whole triple also works.', 'Filling an adjacency list.'),
      N(10, 'Records the tunnel as entering room v.', 'The backward search follows it from v back to u; the score is not needed there.', 'Pushes u onto back[v].', 'A second forward search from every room would replace this list.', 'Filling a reversed adjacency list.'),
      N(12, 'Marks no room as reachable from room 1 yet.', 'Only loops in rooms you can actually get to can matter.', 'One false per room.', 'A Set of rooms works as well.', 'Visited flags for a graph search.'),
      N(13, 'Marks no room as able to reach room n yet.', 'A loop whose rooms cannot get to room n does not change the final score.', 'One false per room.', 'A Set of rooms works as well.', 'Visited flags for a graph search.'),
      N(14, 'Enters the forward search at room u.', 'It marks every room reachable from room 1.', 'A depth-first search: mark, then visit unmarked neighbours.', 'A breadth-first search with a queue marks the same rooms.', 'Reachability in a directed graph.'),
      N(15, 'Marks room u as reachable from room 1.', 'It is marked before its neighbours so that loops do not recurse forever.', 'Sets fromStart[u] to true.', 'Marking after the loop could visit a room twice in a cycle.', 'The visit step of depth-first search.'),
      N(16, 'Looks at each tunnel leaving u.', 'Every room one tunnel away is reachable too.', 'Destructuring takes only the target room v.', 'The score is not needed to decide reachability.', 'Expanding a node in a graph search.'),
      N(17, 'Checks whether the neighbour is still unmarked.', 'Visiting a marked room again would add nothing and could loop forever.', 'Tests fromStart[v].', 'Checking at entry instead (return if marked) is the same idea.', 'Avoiding repeated visits.'),
      N(18, 'Continues the forward search from the neighbour.', 'Rooms reachable from v are reachable from room 1 as well.', 'A recursive call.', 'An explicit stack would avoid recursion on very large maps.', 'Depth-first search.'),
      N(22, 'Enters the backward search at room v.', 'It marks every room from which room n can be reached.', 'Follows tunnels in reverse, from where they end to where they start.', 'Testing each room with its own forward search would cost n searches.', 'Reachability to a target in a directed graph.'),
      N(23, 'Marks room v as able to reach room n.', 'It is marked first so that loops do not recurse forever.', 'Sets toEnd[v] to true.', 'Marking after the loop could visit a room twice.', 'The visit step of depth-first search.'),
      N(24, 'Looks at each room u with a tunnel into v.', 'If v leads to room n, so does any room with a tunnel into v.', 'Reads the reversed list back[v].', 'Scanning all tunnels for ones ending at v is slower.', 'Walking a graph backwards.'),
      N(25, 'Checks whether u is still unmarked.', 'A marked room has already been handled.', 'Reads the flag toEnd[u] for the start room.', 'Checking at entry instead is the same idea.', 'Avoiding repeated visits.'),
      N(26, 'Continues the backward search from u.', 'Rooms that lead into u also lead to room n.', 'A recursive call.', 'An explicit stack avoids recursion on very large maps.', 'Depth-first search on the reversed graph.'),
      N(30, 'Runs the forward search from room 1.', 'Fills fromStart for every room.', 'One call marks everything reachable.', 'Nothing simpler finds all reachable rooms.', 'Starting a reachability search.'),
      N(31, 'Runs the backward search from room n.', 'Fills toEnd for every room.', 'One call marks everything that leads to room n.', 'Nothing simpler finds all rooms leading to n.', 'Starting a reverse reachability search.'),
      N(32, 'Starts with no route found yet.', 'Scores can be negative, so 0 is not a safe "nothing yet" value.', 'null means "no route has reached room n so far".', '-Infinity also works as the starting value.', 'A running maximum over possibly negative values.'),
      N(33, 'Assumes no gaining loop until one is found.', 'Only a positive loop on a usable route makes the score unlimited.', 'A flag set by the loop search.', 'Returning straight from deep inside the recursion would need extra checks on every level.', 'Remembering a discovery made inside a recursive search.'),
      N(34, 'Marks no room as on the current route.', 'A simple route or loop visits each room at most once.', 'One false per room, shared by both searches.', 'Passing a fresh copy into each call costs more memory.', 'Backtracking with a shared visited array.'),
      N(35, 'Enters the route search at room u with the score so far.', 'It tries every simple route from room 1 to room n.', 'Backtracking: go deeper, then undo.', 'Dynamic programming cannot be used directly because loops are allowed.', 'Enumerating simple paths.'),
      N(36, 'Checks whether the route has reached room n.', 'A route ends as soon as it arrives in room n.', 'Compares u with n.', 'Continuing past n could only come back to n through a loop, which a simple route cannot do.', 'The goal test of a path search.'),
      N(37, 'Keeps the larger of the best score and this route\'s score.', 'The answer is the highest score over all routes.', 'The first route sets best; later ones are compared with Math.max.', 'Starting best at -Infinity would remove the null check.', 'Updating a running maximum.'),
      N(38, 'Stops this route: it is complete.', 'Room n is the finish line.', 'return leaves the call without exploring further.', 'Exploring on would only waste work.', 'Ending a branch of a backtracking search.'),
      N(40, 'Marks room u as on the current route.', 'A simple route may not enter u again.', 'Sets used[u] to true.', 'Passing a set of rooms down the recursion does the same with copies.', 'The "choose" step of backtracking.'),
      N(41, 'Tries each tunnel leaving u.', 'Each one starts a different continuation of the route.', 'Destructuring gives the target room and the tunnel\'s score.', 'Scanning the whole tunnel list is slower.', 'Branching in a backtracking search.'),
      N(42, 'Checks that the next room is not already on the route.', 'Entering it again would make a loop, which the simple-route search leaves to the loop check.', 'Reads the flag used[v] for the next room.', 'Allowing repeats would never end on a loop.', 'Keeping paths simple.'),
      N(43, 'Extends the route into room v.', 'The score grows by the tunnel\'s score.', 'A recursive call with score + w.', 'An explicit stack would avoid recursion.', 'Going one level deeper in backtracking.'),
      N(46, 'Takes room u off the current route.', 'Other routes may pass through u in a different order.', 'Sets used[u] back to false.', 'Without undoing, later routes would wrongly avoid u.', 'The "unchoose" step of backtracking.'),
      N(48, 'Enters the loop search: loops that start and end at room s.', 'A loop with a positive total, on a usable route, makes the score unlimited.', 'Backtracking from s through rooms numbered above s, looking for a way back to s.', 'Bellman-Ford finds such loops without listing them all.', 'Enumerating simple cycles.'),
      N(49, 'Marks room u as on the current loop.', 'A simple loop may not pass a room twice.', 'Sets used[u] to true.', 'A set of rooms passed down the recursion does the same.', 'The "choose" step of backtracking.'),
      N(50, 'Tries each tunnel leaving u.', 'Each one either closes the loop or extends it.', 'Destructuring gives the target and the score.', 'Scanning the whole tunnel list is slower.', 'Branching in a backtracking search.'),
      N(51, 'Checks whether this tunnel closes a loop with a positive total.', 'Going round such a loop again and again raises the score without limit.', 'The tunnel must lead back to s, and score + w must be above 0.', 'Comparing with >= 0 would wrongly flag loops that gain nothing.', 'Detecting a positive cycle.'),
      N(52, 'Records that the score is unlimited.', 'One gaining loop on a usable route is enough.', 'Sets the flag; the searches carry on but the answer is settled.', 'Throwing an exception would stop at once but is harder to follow.', 'Remembering a discovery made deep in a recursion.'),
      N(54, 'Checks whether the loop can go on into room v.', 'Only rooms numbered above s are used, so each loop is found once, from its smallest room.', 'v > s and v not already on the loop.', 'Allowing smaller rooms would find each loop several times.', 'Listing each cycle once.'),
      N(55, 'Extends the loop into room v.', 'The loop\'s total grows by the tunnel\'s score.', 'A recursive call with score + w.', 'An explicit stack would avoid recursion.', 'Going one level deeper in backtracking.'),
      N(58, 'Takes room u off the current loop.', 'Other loops may pass through u.', 'Sets used[u] back to false.', 'Without undoing, later loops would wrongly avoid u.', 'The "unchoose" step of backtracking.'),
      N(60, 'Tries every simple route from room 1, with score 0.', 'Fills best with the highest simple-route score.', 'One call starts the whole backtracking search.', 'Nothing simpler lists every route.', 'Starting a path search.'),
      N(61, 'Takes each room s as the smallest room of a loop.', 'Every simple loop has one smallest room, so it is found exactly once.', 's runs from 1 to n.', 'Starting loops from every room without the "above s" rule finds each loop many times.', 'Enumerating cycles by their smallest node.'),
      N(62, 'Checks that room s is reachable from room 1 and leads to room n.', 'Only then can a route pick up the loop on its way; other loops cannot change the answer.', 'Both flags must be true.', 'Checking every loop regardless would wrongly answer -1 for loops off the route.', 'Restricting attention to the useful part of a graph.'),
      N(63, 'Searches for loops starting and ending at room s.', 'A positive one makes the score unlimited.', 'Calls the loop search with an empty loop and total 0.', 'Bellman-Ford would find such loops without listing them.', 'Looking for positive cycles.'),
      N(66, 'Checks whether a gaining loop was found.', 'Then the score has no upper limit.', 'Reads the flag set by the loop search.', 'Nothing simpler reports the discovery.', 'Turning a search result into an answer.'),
      N(67, 'Returns -1: the score can grow without limit.', 'The problem asks for -1 in that case.', 'Leaves solve at once.', 'Some versions ask for a different marker; -1 is this one\'s.', 'Reporting an unbounded answer.'),
      N(69, 'Returns the best simple-route score.', 'With no gaining loop to use, no route can beat the best simple one.', 'best holds the maximum over all simple routes.', 'Returning the route itself would need it stored during the search.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n!·n)', space: 'O(n + m)', reason: 'There can be about n! simple routes and loops on a dense map, each costing up to n steps to walk; the lists and flags take O(n + m) memory.' },
  },
  optimal: {
    name: 'Bellman-Ford for the highest score',
    idea: 'Bellman-Ford, turned to maximise: relax every tunnel n - 1 times, so every best simple route is found. Mark the rooms that lead to room n. If any tunnel can still raise the score of a room that leads to room n, a gaining loop feeds that room, and the answer is -1.',
    watch: ['dist', 'round', 'u', 'v', 'w', 'toEnd'],
    listing: `function solve({ n, tunnels }) {
  const dist = Array(n + 1).fill(null);
  dist[1] = 0;
  for (let round = 1; round < n; round++) {
    for (const [u, v, w] of tunnels) {
      if (dist[u] !== null && (dist[v] === null || dist[u] + w > dist[v])) {
        dist[v] = dist[u] + w;
      }
    }
  }
  const toEnd = Array(n + 1).fill(false);
  toEnd[n] = true;
  for (let round = 1; round < n; round++) {
    for (const [u, v] of tunnels) {
      if (toEnd[v]) {
        toEnd[u] = true;
      }
    }
  }
  for (const [u, v, w] of tunnels) {
    if (dist[u] !== null && dist[u] + w > dist[v] && toEnd[v]) {
      return -1;
    }
  }
  return dist[n];
}`,
    notes: [
      header,
      N(2, 'Marks every room as not reached yet.', 'Scores can be negative, so 0 cannot mean "not reached".', 'null in every slot, rooms 0 to n.', '-Infinity also works and makes the comparisons shorter.', 'The starting table of a shortest- or longest-path algorithm.'),
      N(3, 'Room 1 is reached with score 0.', 'Every route starts there with nothing collected.', 'dist[1] becomes 0.', 'Nothing simpler seeds the search.', 'Seeding a single-source path algorithm.'),
      N(4, 'Repeats the relaxation n - 1 times.', 'A best simple route uses at most n - 1 tunnels; each round extends the known routes by one tunnel.', 'round counts from 1 to n - 1.', 'Stopping early when a round changes nothing is a common speed-up.', 'The outer loop of Bellman-Ford.'),
      N(5, 'Looks at every tunnel, from u to v with score w.', 'Any tunnel may improve the best known score of its end room.', 'Destructuring splits the triple.', 'Using adjacency lists visits the same tunnels in another order.', 'Relaxing all edges.'),
      N(6, 'Checks whether going through this tunnel beats v\'s best known score.', 'Room u must be reached already; then u\'s score plus w is a real score for v.', 'Unreached v is beaten by anything; otherwise compare the sums.', 'Using -Infinity for unreached rooms would shorten this test to one comparison.', 'The relaxation test, turned round to maximise.'),
      N(7, 'Raises v\'s best known score.', 'A better route to v has been found.', 'dist[v] takes dist[u] + w.', 'Keeping the previous room too would let the route be printed.', 'Relaxing an edge.'),
      N(11, 'Marks no room as leading to room n yet.', 'A gaining loop only matters if the route can still finish in room n afterwards.', 'One false per room.', 'A reversed depth-first search would fill the same flags.', 'Reverse reachability.'),
      N(12, 'Room n leads to itself.', 'It is the finish line.', 'toEnd[n] becomes true.', 'Nothing simpler seeds the reverse search.', 'Seeding reverse reachability.'),
      N(13, 'Repeats the spreading n - 1 times.', 'Any room that reaches n does so in at most n - 1 tunnels.', 'round counts from 1 to n - 1.', 'A depth-first search on reversed tunnels does it in one pass.', 'Bellman-Ford style reachability.'),
      N(14, 'Looks at every tunnel from u to v.', 'If v leads to room n, so does u.', 'Destructuring takes the two rooms.', 'The score is not needed for reachability.', 'Spreading a property backwards along edges.'),
      N(15, 'Checks whether the tunnel ends in a room that leads to room n.', 'Then its start room leads to room n as well.', 'Reads the flag toEnd[v] for the end room.', 'Nothing simpler tests it.', 'Spreading a property backwards along edges.'),
      N(16, 'Marks u as leading to room n.', 'From u, this tunnel then the route from v reach room n.', 'Sets toEnd[u] to true.', 'Nothing simpler records it.', 'Spreading a property backwards along edges.'),
      N(20, 'Checks every tunnel once more for a further improvement.', 'After n - 1 rounds no simple route can improve; an improvement now comes from a gaining loop.', 'Destructuring splits each triple.', 'Running n more rounds and tracking which rooms change also works.', 'The negative-cycle check of Bellman-Ford, turned to positive.'),
      N(21, 'Checks for a further gain into a room that leads to room n.', 'Such a gain means a gaining loop feeds that room, and the route can continue to room n.', 'Reached u, a larger sum than dist[v], and toEnd[v].', 'Without toEnd[v], a gaining loop that cannot reach room n would wrongly give -1.', 'Detecting an unbounded longest path.'),
      N(22, 'Returns -1: the score can grow without limit.', 'The problem asks for -1 in that case.', 'Leaves solve at once.', 'Some versions ask for a different marker; -1 is this one\'s.', 'Reporting an unbounded answer.'),
      N(25, 'Returns the best score for room n.', 'No gaining loop can reach room n, so the n - 1 rounds found the true maximum.', 'dist[n] is set, since room n is reachable.', 'Returning the route itself would need the previous rooms stored.', 'The end of Bellman-Ford.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n)', reason: 'Two sets of n - 1 rounds over all m tunnels, plus one final check; only per-room scores and flags are stored.' },
  },
  teaching: {
    statement: 'A map has n rooms numbered 1 to n and some one-way tunnels. Each tunnel changes your score by a whole number, which may be negative, and tunnels may be used any number of times. You start in room 1 with score 0 and must finish in room n (it is always reachable). Return the highest score you can finish with, or -1 if the score can be made as large as you like.',
    inputFormat: 'n: the number of rooms. tunnels: one per line as "from to score".',
    outputFormat: 'One number: the highest final score, or -1 if it has no upper limit.',
    intuition: 'Turn every score into its negative and this is a shortest path with negative edges, so Bellman-Ford fits. The score is unlimited exactly when a loop with a positive total can be reached from room 1 and can still get to room n.',
    bruteForce: 'Try every simple route from room 1 to room n and keep the best score; then try every simple loop through rooms that are reachable from room 1 and lead to room n, and answer -1 if one has a positive total. Exponential in n.',
    optimal: 'Bellman-Ford maximising: n - 1 rounds of relaxing all tunnels, then mark the rooms that lead to room n, then one more pass: any tunnel that still improves a room leading to room n means -1. O(n·m).',
    edgeCases: ['n = 1: you are already in room n, so the answer is 0 unless a gaining loop starts at room 1.', 'A gaining loop that cannot reach room n does not matter.', 'All scores negative: the answer is negative too.', 'Scores near 10⁹ add up past the 32-bit range; use 64-bit numbers.', 'A real best score of -1 prints the same as "unlimited"; that is how the task is posed.'],
    mistakes: ['Answering -1 for any positive loop, even one that cannot lead to room n.', 'Using 0 for "not reached" although scores can be negative.', 'Running Dijkstra: it is wrong when scores can be negative or must be maximised.', 'Storing scores in 32-bit integers.'],
    hints: ['If you negate every score, which classic shortest-path algorithm handles negative edges?', 'After n - 1 rounds, what does it mean if a tunnel can still improve a room?', 'Does a gaining loop matter if you cannot get from it to room n?'],
    interview: 'Say "longest path with cycles allowed = shortest path on negated weights", reach for Bellman-Ford, and make sure to mention the reachability filter: only positive cycles on some 1 → n route make the answer unbounded.',
  },
  examples: [
    { name: 'A losing loop is ignored', raw: { n: '4', tunnels: '1 2 3\n2 3 4\n3 4 2\n1 3 -1\n2 4 5\n3 2 -6' }, why: 'The loop 2 → 3 → 2 loses 2 points, so it never helps; the best route 1 → 2 → 3 → 4 scores 9.' },
    { name: 'A gaining loop on the way', raw: { n: '3', tunnels: '1 2 1\n2 3 1\n3 2 1' }, why: 'Going 2 → 3 → 2 gains 2 points each time and room 3 is still reachable afterwards, so the answer is -1.' },
    { name: 'A gaining loop off the route', raw: { n: '3', tunnels: '1 3 5\n1 2 -2\n2 2 4' }, why: 'Room 2 has a gaining loop but no tunnel from room 2 leads to room 3, so it does not matter: 5.' },
    { name: 'One room, a losing loop', raw: { n: '1', tunnels: '1 1 -3' }, why: 'You start in the finishing room; the loop only loses points, so the answer is 0.' },
    { name: 'Huge negative score', raw: { n: '2', tunnels: '1 2 -1000000000' }, why: 'The only route costs 10⁹ points: the answer is negative and far beyond small integers.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const big = rand() < 0.15;
    const score = (): number => (big ? randInt(rand, -BIG, BIG) : randInt(rand, -10, 6));
    const ts: string[] = [];
    let at = 1;
    while (at < n) {
      const next = randInt(rand, at + 1, n);
      ts.push(`${S(at)} ${S(next)} ${S(score())}`);
      at = next;
    }
    const extra = randInt(rand, n === 1 ? 1 : 0, Math.min(8 - ts.length, 4));
    for (let k = 0; k < extra; k++) ts.push(`${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))} ${S(score())}`);
    return { n: S(n), tunnels: ts.join('\n') };
  },
});
