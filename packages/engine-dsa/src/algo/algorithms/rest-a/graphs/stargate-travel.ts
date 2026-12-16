import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly stargates: number[][];
  readonly time: number[][];
}

const header = solveNote(
  'returns the earliest second you can reach planet n from planet 1, starting at second 0, or -1 if you never can',
  'n, the stargates as [u, v, w] triples, and time, the blocked departure seconds of each planet',
  'A plain function over arrays keeps each relaxation and each wait visible in the trace.',
  'Earliest-arrival routing with timetables: trains, flights, network links with busy slots.',
);

const MAX_N = 6;
const MAX_GATES = 8;
const MAX_W = 9;
const MAX_T = 30;
const MAX_BLOCKED = 6;

const numOr = (x: unknown, d: number): number => (typeof x === 'number' ? x : d);

/** The planets and stargates, with the best arrival time known so far on each planet. */
function picture(v: Vars, input: In): Viz {
  const best = Array.isArray(v['best']) ? (v['best'] as unknown[]) : [];
  const heap = Array.isArray(v['heap']) ? (v['heap'] as unknown[]) : [];
  const u = numOr(v['u'], -1);
  const w = numOr(v['v'], -1);
  return {
    kind: 'graph',
    n: input.n + 1,
    edges: input.stargates.map(([a, b, c]) => ({ u: a ?? 0, v: b ?? 0, w: c ?? 0 })),
    directed: false,
    current: u >= 1 && u <= input.n ? u : null,
    settled: [],
    frontier: heap.map((x) => (Array.isArray(x) ? `${S(x[1])} at ${S(x[0])}s` : '')),
    frontierLabel: 'heap: planet at arrival second, earliest first (node 0 is unused)',
    dist: Array.from({ length: input.n + 1 }, (_, k): number | null => {
      const x = best[k];
      return k === 0 || typeof x !== 'number' || x < 0 ? null : x;
    }),
    edge: u >= 1 && w >= 1 ? ([u, w] as const) : null,
    treeEdges: [],
  };
}

export const stargateTravel = problem<In, number>({
  id: 'stargate-travel',
  title: 'Stargate Travel',
  source: restCredit(1266, 'Stargate Travel', [tufPage('stargate-travel', 'Stargate Travel')]),
  family: 'graph',
  catalogueIds: ['t1266'],
  fields: [
    { name: 'n', label: 'Planets n', hint: 'A whole number from 2 to 6.' },
    { name: 'stargates', label: 'Stargates', hint: 'One "u v w" per line: a two-way gate between planets u and v (1 to n, different) taking w seconds (1 to 9). Up to 8 gates, at most one per pair. Leave empty for none.', multiline: true },
    { name: 'time', label: 'Blocked seconds', hint: 'Exactly n lines; line k lists the seconds (0 to 30, strictly increasing, up to 6) when nobody may leave planet k, or "-" for none.', multiline: true },
  ],
  limits: '2 ≤ n ≤ 6, up to 8 stargates with 1 ≤ w ≤ 9, and up to 6 blocked seconds per planet, each from 0 to 30. (The original allows 10^5 planets and gates, weights up to 10^4 and seconds below 10^9.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const gateLines = (raw['stargates'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (gateLines.length > MAX_GATES) return err('stargates', `${S(gateLines.length)} stargates is over the limit of ${S(MAX_GATES)}.`);
    const stargates: number[][] = [];
    const pairs = new Set<string>();
    for (const [i, line] of gateLines.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 3 || !parts.every((p) => /^-?\d+$/.test(p))) return err('stargates', `Line ${S(i + 1)} ("${line}") should be "u v w", three whole numbers.`);
      const [u, v, w] = parts.map(Number) as [number, number, number];
      if (u < 1 || u > n.input || v < 1 || v > n.input) return err('stargates', `Line ${S(i + 1)}: planets are numbered 1 to ${S(n.input)}.`);
      if (u === v) return err('stargates', `Line ${S(i + 1)}: a stargate must join two different planets.`);
      if (w < 1 || w > MAX_W) return err('stargates', `Line ${S(i + 1)}: the travel time must be from 1 to ${S(MAX_W)}.`);
      const key = `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
      if (pairs.has(key)) return err('stargates', `Line ${S(i + 1)}: planets ${S(u)} and ${S(v)} already have a stargate; at most one per pair.`);
      pairs.add(key);
      stargates.push([u, v, w]);
    }
    const timeLines = (raw['time'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (timeLines.length !== n.input) return err('time', `Give exactly n = ${S(n.input)} lines, one per planet ("-" for a planet with no blocked seconds); found ${S(timeLines.length)}.`);
    const time: number[][] = [];
    for (const [k, line] of timeLines.entries()) {
      if (line === '-') {
        time.push([]);
        continue;
      }
      const parts = line.split(/[\s,]+/);
      if (!parts.every((p) => /^\d+$/.test(p))) return err('time', `Line ${S(k + 1)} ("${line}") should be whole seconds separated by spaces, or "-".`);
      const secs = parts.map(Number);
      if (secs.length > MAX_BLOCKED) return err('time', `Planet ${S(k + 1)} has ${S(secs.length)} blocked seconds; the limit here is ${S(MAX_BLOCKED)}.`);
      if (secs.some((x) => x > MAX_T)) return err('time', `Planet ${S(k + 1)}: blocked seconds must be from 0 to ${S(MAX_T)}.`);
      for (let j = 1; j < secs.length; j++) if ((secs[j] ?? 0) <= (secs[j - 1] ?? 0)) return err('time', `Planet ${S(k + 1)}: the seconds must be strictly increasing.`);
      time.push(secs);
    }
    return { ok: true, input: { n: n.input, stargates, time } };
  },
  oracle({ n, stargates, time }) {
    const LAST = 200;
    const here: boolean[] = Array.from({ length: n + 1 }, (): boolean => false);
    const landing: number[][] = Array.from({ length: LAST + MAX_W + 2 }, (): number[] => []);
    here[1] = true;
    for (let sec = 0; sec <= LAST; sec++) {
      for (const p of landing[sec] ?? []) here[p] = true;
      if (here[n] === true) return sec;
      for (const [u, v, w] of stargates) {
        for (const [from, to] of [[u ?? 0, v ?? 0], [v ?? 0, u ?? 0]] as const) {
          if (here[from] === true && from !== n && !(time[from - 1] ?? []).includes(sec)) landing[sec + (w ?? 0)]?.push(to);
        }
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Relax every stargate n - 1 times',
    idea: 'Treat it like Bellman-Ford. Keep the best known arrival second on every planet. In each round, try every stargate in both directions: from a planet you can reach, wait while the departure second is blocked, then see whether arriving through this gate beats the other end\'s best. Arriving earlier never makes you leave later, so n - 1 rounds settle every best arrival.',
    watch: ['best', 'round', 'a', 'b', 'w', 'u', 'v', 'leave'],
    listing: `function solve({ n, stargates, time }) {
  const best = Array(n + 1).fill(-1);
  best[1] = 0;
  for (let round = 1; round < n; round++) {
    for (const [a, b, w] of stargates) {
      for (const [u, v] of [[a, b], [b, a]]) {
        if (best[u] !== -1) {
          let leave = best[u];
          while (time[u - 1].includes(leave)) {
            leave++;
          }
          if (best[v] === -1 || leave + w < best[v]) {
            best[v] = leave + w;
          }
        }
      }
    }
  }
  return best[n];
}`,
    notes: [
      header,
      N(2, 'Makes the table of best arrival seconds, with -1 meaning not reached yet.', 'Each planet\'s earliest arrival is improved round by round.', 'Index k is planet k; index 0 is never used.', 'Using -1 instead of Infinity keeps the table readable and the answer ready for "unreachable".', 'A distance table for a shortest-path search.'),
      N(3, 'Sets planet 1\'s arrival to second 0.', 'You start on planet 1 at second 0.', 'best[1] = 0 is the only known value at first.', 'Leaving the start at -1 would mean nothing could ever be relaxed.', 'Initialising the source of a shortest-path search.'),
      N(4, 'Repeats the full pass over the stargates n - 1 times.', 'A best route uses at most n - 1 gates, and each round fixes at least one more gate of it.', 'round counts 1 to n - 1; its value is not used inside.', 'Stopping early when a round changes nothing would save time but adds a flag.', 'Bellman-Ford\'s round count.'),
      N(5, 'Takes each stargate: planets a and b, w seconds apart.', 'Every gate may improve the arrival on one of its ends.', 'Destructuring the triple names its three parts.', 'An adjacency list is not needed because every gate is tried anyway.', 'Scanning an edge list.'),
      N(6, 'Tries the gate in both directions, a to b and b to a.', 'Stargates are two-way, so either end can be the departure.', 'u is where you leave, v is where you arrive.', 'Storing each gate twice up front would double the edge list instead.', 'Relaxing an undirected edge as two directed ones.'),
      N(7, 'Checks that the departure planet has been reached at all.', 'You cannot leave a planet you have not arrived on.', 'best[u] is -1 for planets not reached yet.', 'Skipping here avoids treating -1 as an arrival second.', 'Guarding a relaxation against unreached nodes.'),
      N(8, 'Starts the departure at the second you arrive on planet u.', 'You leave as early as possible; waiting voluntarily never helps.', 'leave is copied from best[u] and may grow while it is blocked.', 'Waiting at the arrival planet does not matter; only departures are blocked.', 'Earliest departure from a node.'),
      N(9, 'Keeps waiting while the chosen second is a blocked departure second on u.', 'Other travellers hold the gate at those seconds, so you must wait one more second.', 'time[u - 1] holds planet u\'s blocked seconds; includes looks for leave.', 'A pointer into the sorted list would be faster; includes is simpler for short lists.', 'Waiting out a timetable of busy slots.'),
      N(10, 'Waits one more second.', 'The current second is blocked, so the next one is tried.', 'leave++ moves to the following second.', 'Jumping straight past a run of blocked seconds gives the same result.', 'Advancing time by one step.'),
      N(12, 'Checks whether arriving through this gate beats v\'s best arrival.', 'Only an earlier arrival can help routes that continue from v.', 'leave + w is the arrival second on v; -1 means v has no arrival yet.', 'The -1 test comes first so it is never compared as a second.', 'The relaxation test of a shortest-path algorithm.'),
      N(13, 'Records the earlier arrival on planet v.', 'Every later relaxation from v can now start from this time.', 'best[v] takes leave + w.', 'Remembering which gate was used would allow printing the route too.', 'Relaxing an edge.'),
      N(19, 'Returns planet n\'s earliest arrival, or -1 if it was never reached.', 'After n - 1 rounds every best arrival is final.', 'best[n] is still -1 only when no chain of gates leads there.', 'Blocked seconds on planet n never matter because you do not leave it.', 'Reading the answer from a distance table.'),
    ],
    complexity: { time: 'O(n * (m + T))', space: 'O(n)', reason: 'n - 1 rounds try all m gates twice; the waiting checks add at most the total number of blocked seconds T per round. The table holds one entry per planet.' },
  },
  optimal: {
    name: 'Dijkstra with a min-heap and waiting',
    idea: 'Always expand the planet with the earliest known arrival, taken from a min-heap. Once a planet comes off the heap its arrival is final, because arriving earlier never means leaving later. Wait out its blocked seconds once, then offer each neighbour the arrival leave + w. The first time planet n comes off the heap, that second is the answer.',
    watch: ['adj', 'best', 'heap', 't', 'u', 'leave', 'v', 'w', 'item', 'k', 'm', 'top', 'last', 'a', 'b'],
    listing: `function solve({ n, stargates, time }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [a, b, w] of stargates) {
    adj[a].push([b, w]);
    adj[b].push([a, w]);
  }
  const best = Array(n + 1).fill(-1);
  const heap = [];
  function push(item) {
    heap.push(item);
    let k = heap.length - 1;
    while (k > 0 && heap[(k - 1) >> 1][0] > heap[k][0]) {
      [heap[k], heap[(k - 1) >> 1]] = [heap[(k - 1) >> 1], heap[k]];
      k = (k - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    let k = 0;
    let m = 0;
    if (heap.length > 0) {
      heap[0] = last;
      while (true) {
        m = k;
        if (2 * k + 1 < heap.length && heap[2 * k + 1][0] < heap[m][0]) m = 2 * k + 1;
        if (2 * k + 2 < heap.length && heap[2 * k + 2][0] < heap[m][0]) m = 2 * k + 2;
        if (m === k) break;
        [heap[k], heap[m]] = [heap[m], heap[k]];
        k = m;
      }
    }
    return top;
  }
  best[1] = 0;
  push([0, 1]);
  let t = 0, u = 1, leave = 0;
  while (heap.length > 0) {
    [t, u] = pop();
    if (t > best[u]) continue;
    if (u === n) return t;
    leave = t;
    while (time[u - 1].includes(leave)) {
      leave++;
    }
    for (const [v, w] of adj[u]) {
      if (best[v] === -1 || leave + w < best[v]) {
        best[v] = leave + w;
        push([best[v], v]);
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of gates for every planet.', 'Dijkstra looks only at the gates of the planet it expands, so each planet needs its own list.', 'Index k holds [neighbour, seconds] pairs for planet k; index 0 is unused.', 'Scanning the whole edge list per planet, as the brute force does, would cost m each time.', 'Building an adjacency list.'),
      N(3, 'Takes each stargate once.', 'Every gate is added to the lists of both its planets.', 'a and b are the planets, w the travel seconds.', 'Building the lists once makes every later expansion cheap.', 'Turning an edge list into adjacency lists.'),
      N(4, 'Records that from a you can reach b in w seconds.', 'Gates work both ways, so a\'s list needs b.', 'adj[a].push adds the pair [b, w].', 'Storing only one direction would lose half the routes.', 'Adding one direction of an undirected edge.'),
      N(5, 'Records that from b you can reach a in w seconds.', 'This is the other direction of the same gate.', 'adj[b].push adds the pair [a, w].', 'A separate reverse pass would do the same work later.', 'Adding the other direction of an undirected edge.'),
      N(7, 'Makes the table of best arrival seconds, -1 for not reached.', 'Arrivals are improved as the search finds faster routes.', 'Index k is planet k; index 0 is unused.', '-1 instead of Infinity keeps the table readable and matches the "unreachable" answer.', 'A distance table for Dijkstra.'),
      N(8, 'Starts an empty min-heap of [arrival second, planet] pairs.', 'The search always needs the planet with the earliest arrival next.', 'The heap is an array where each parent is no later than its children.', 'Scanning all planets for the minimum would cost O(n) each time.', 'A priority queue for Dijkstra.'),
      N(9, 'Enters push, which adds one [second, planet] pair to the heap.', 'New, better arrivals must be ready to come out in time order.', 'The pair goes at the end and then rises to its place.', 'A library priority queue would hide these steps.', 'Inserting into a binary heap.'),
      N(10, 'Puts the new pair at the end of the heap array.', 'The end is the only free slot that keeps the tree shape complete.', 'heap.push appends it.', 'It may break the heap order, which the loop below repairs.', 'The first half of a heap insert.'),
      N(11, 'Points k at the new pair\'s slot.', 'k follows the pair as it rises.', 'The last index is heap.length - 1.', 'Tracking the index avoids searching for the pair again.', 'A cursor for sift-up.'),
      N(12, 'Repeats while the pair arrives earlier than its parent.', 'An earlier pair must sit above later ones for the top to be the earliest.', 'The parent of slot k is (k - 1) >> 1, half of k - 1 rounded down.', 'Stopping at k = 0 keeps the root from looking for a parent.', 'Sift-up in a binary heap.'),
      N(13, 'Swaps the pair with its parent.', 'That restores the order between these two slots.', 'Destructuring swaps the two array entries in one statement.', 'A temporary variable would need a separate declaration line.', 'Swapping two array slots.'),
      N(14, 'Moves k up to the parent\'s slot.', 'The pair now sits there and may need to rise further.', 'k becomes (k - 1) >> 1.', 'Recomputing the parent here keeps the loop test simple.', 'Climbing a binary heap.'),
      N(17, 'Enters pop, which removes and returns the earliest pair.', 'Dijkstra always expands the earliest known arrival next.', 'The root is taken, the last pair fills the hole and sinks into place.', 'A library priority queue would hide these steps.', 'Removing the minimum from a binary heap.'),
      N(18, 'Keeps the root, the earliest pair in the heap.', 'It is the value pop must return.', 'heap[0] is the minimum because of the heap order.', 'Reading it before any change is essential; the slot is overwritten next.', 'Taking the minimum of a min-heap.'),
      N(19, 'Takes the last pair off the end of the array.', 'Its slot is freed, and the pair will refill the root.', 'heap.pop removes and returns the last entry.', 'Moving the last pair keeps the tree shape complete.', 'The first step of a heap delete.'),
      N(20, 'Starts the sinking cursor at the root.', 'The moved pair starts at the root and may sink.', 'k = 0 is the root slot.', 'It is declared before the branch so the trace can show it throughout.', 'A cursor for sift-down.'),
      N(21, 'Declares m, the slot of the earliest among a parent and its children.', 'Each sinking step compares three slots.', 'm starts at 0 and is reset at each step.', 'Declaring it before the loop keeps it visible between passes.', 'A helper index for sift-down.'),
      N(22, 'Checks that something is left in the heap after the removal.', 'With the heap now empty there is nothing to move or sink.', 'heap.length is the number of pairs still stored.', 'Without this check the removed last pair would be put back.', 'Handling the single-element heap.'),
      N(23, 'Moves the last pair into the root slot.', 'The root must be refilled to keep one tree.', 'heap[0] = last overwrites the old minimum.', 'Its order is repaired by the loop below.', 'Refilling the root of a heap.'),
      N(24, 'Repeats until the moved pair stops sinking.', 'Each pass moves it down one level, so it ends within the heap\'s height.', 'The loop exits through the break when no child is earlier.', 'A recursive sift-down would do the same with calls.', 'The sift-down loop.'),
      N(25, 'Assumes the pair at k is already the earliest of its family.', 'The two checks below look for an earlier child.', 'm = k before comparing.', 'Starting m at k makes "no change" easy to spot.', 'Finding the smallest of three.'),
      N(26, 'Takes the left child instead if it exists and arrives earlier.', 'An earlier child must move above the sinking pair.', 'The left child of k is at 2 * k + 1.', 'The existence test comes first so no missing slot is read.', 'Comparing with the left child.'),
      N(27, 'Takes the right child instead if it exists and is earlier still.', 'The earliest of the three must end up on top.', 'The right child of k is at 2 * k + 2.', 'Comparing with heap[m], not heap[k], picks the smaller child.', 'Comparing with the right child.'),
      N(28, 'Stops when neither child is earlier than the pair.', 'The heap order holds again, so sinking is done.', 'm === k means no child won.', 'Continuing would only compare the same slots again.', 'Ending sift-down.'),
      N(29, 'Swaps the pair with its earlier child.', 'That puts the earlier pair on top of this family.', 'Destructuring swaps the two slots in one statement.', 'A temporary variable would need an extra line.', 'Swapping two heap slots.'),
      N(30, 'Moves k down to the child\'s slot.', 'The pair now sits there and may need to sink further.', 'k becomes m, the child slot just swapped into.', 'Forgetting this would compare the same family forever.', 'Descending a binary heap.'),
      N(33, 'Returns the earliest pair that was removed.', 'The search expands it next.', 'top was saved before the heap changed.', 'Returning heap[0] here would give the new root instead.', 'Finishing a heap delete.'),
      N(35, 'Sets planet 1\'s arrival to second 0.', 'You start there at second 0.', 'best[1] = 0 is the only known value at first.', 'Without it the first relaxation test would see -1.', 'Initialising Dijkstra\'s source.'),
      N(36, 'Puts the start, planet 1 at second 0, in the heap.', 'The search begins by expanding planet 1.', 'push adds the pair [0, 1].', 'Pushing every planet up front would need a decrease-key operation.', 'Seeding the priority queue.'),
      N(37, 'Declares the second, planet and departure second being worked on.', 'Declaring them once keeps them visible in the trace across passes.', 't is an arrival second, u a planet, leave a departure second.', 'Declaring them inside the loop would hide them between passes.', 'Loop variables declared up front so they can be watched.'),
      N(38, 'Repeats while some arrival is still waiting in the heap.', 'An empty heap means every reachable planet has been expanded.', 'heap.length > 0 means a pair is waiting.', 'Reaching planet n returns earlier, inside the loop.', 'The main loop of Dijkstra.'),
      N(39, 'Takes the earliest waiting arrival: second t on planet u.', 'The earliest arrival in the heap can no longer be beaten.', 'pop returns the root pair, which is destructured into t and u.', 'This is the step that makes Dijkstra correct for non-negative times.', 'Extracting the minimum in Dijkstra.'),
      N(40, 'Skips the pair if a better arrival on u was already found.', 'Older, worse pairs stay in the heap when a better one is pushed.', 't > best[u] means this pair is out of date.', 'This "lazy deletion" avoids a decrease-key operation.', 'Ignoring stale heap entries.'),
      N(41, 'Stops at planet n and returns its arrival second.', 'The first time n comes off the heap its arrival is the earliest possible.', 'Blocked seconds on n do not matter because you do not leave it.', 'Finishing the whole search would only waste time.', 'Early exit at the target in Dijkstra.'),
      N(42, 'Starts the departure at the arrival second t.', 'You leave planet u as soon as the gate is free.', 'leave is copied from t and may grow while it is blocked.', 'Waiting longer than needed can never help, since arriving earlier never means leaving later.', 'Earliest departure from a node.'),
      N(43, 'Keeps waiting while this second is blocked on planet u.', 'Other travellers hold u\'s gates at those seconds.', 'time[u - 1] lists u\'s blocked seconds; includes looks for leave.', 'Since each planet is expanded once, the waiting is done once per planet.', 'Waiting out a timetable of busy slots.'),
      N(44, 'Waits one more second.', 'The current second is blocked, so the next one is tried.', 'leave++ moves to the following second.', 'A pointer through the sorted list would skip the includes scans.', 'Advancing time by one step.'),
      N(46, 'Goes through every gate leaving planet u.', 'Each neighbour may now be reached earlier through u.', 'v is the planet at the far end and w the travel seconds.', 'Only u\'s own gates are tried, not the whole edge list.', 'Scanning a node\'s adjacency list.'),
      N(47, 'Checks whether arriving through this gate beats v\'s best arrival.', 'Only an earlier arrival is worth pushing.', 'leave + w is the arrival on v; -1 means v has none yet.', 'The -1 test comes first so it is never compared as a second.', 'The relaxation test of Dijkstra.'),
      N(48, 'Records the earlier arrival on planet v.', 'Later pairs for v can now be recognised as stale.', 'best[v] takes leave + w.', 'Remembering u as v\'s parent would allow printing the route.', 'Relaxing an edge.'),
      N(49, 'Pushes v with its new arrival second into the heap.', 'v must be expanded in time order like every other planet.', 'push adds [best[v], v] and lets it rise into place.', 'Any older pair for v stays behind and is skipped later.', 'Lazy insertion into the priority queue.'),
      N(53, 'Returns -1 because planet n was never reached.', 'The heap emptied without planet n coming off it.', 'No chain of stargates links planet 1 to planet n.', 'Returning best[n] would give the same -1 here.', 'Reporting an unreachable target.'),
    ],
    complexity: { time: 'O((n + m) log n + T)', space: 'O(n + m)', reason: 'Each gate can push one pair, and every push or pop costs log of the heap size; each planet waits out its blocked seconds T at most once. Lists, table and heap hold O(n + m) entries.' },
  },
  teaching: {
    statement: 'There are n planets numbered 1 to n, linked by two-way stargates: a gate [u, v, w] takes w seconds to cross between planets u and v. You are on planet 1 at second 0 and want to reach planet n. For every planet k you are given the seconds at which other travellers are using its gates (time[k - 1], in increasing order): you cannot depart from planet k at those seconds. If you want to leave at a blocked second, you wait one second and try again, so you leave at the first free second. Blocked seconds on planet n do not matter, as you never leave it. Find the earliest second you can arrive on planet n, or -1 if no route exists.',
    inputFormat: 'n: 2 to 6 planets. stargates: up to 8 lines "u v w" (planets 1 to n, different, at most one gate per pair, 1 ≤ w ≤ 9). time: n lines, the k-th listing planet k\'s blocked seconds (0 to 30, strictly increasing, up to 6) or "-" for none.',
    outputFormat: 'One whole number: the earliest arrival second on planet n, or -1.',
    intuition: 'It is a shortest-path problem where the cost of leaving a planet depends on when you arrive. The key fact is that arriving earlier never makes you leave later (the waiting rule keeps the order), so the usual shortest-path reasoning still works: the earliest arrival on each planet is all that matters.',
    bruteForce: 'Bellman-Ford: n - 1 rounds, each trying every gate in both directions, waiting out the blocked seconds and keeping the earliest arrival per planet. O(n·m) gate checks, too slow for 10^5 planets and gates.',
    optimal: 'Dijkstra with a min-heap: expand planets in order of arrival, wait once per planet, push improved neighbours, and stop when planet n comes off the heap. O((n + m) log n) plus the blocked seconds.',
    edgeCases: ['No stargates at all: planet n cannot be reached, answer -1.', 'Planet 1 blocked at second 0 (and onward): you wait before your very first departure.', 'Blocked seconds on planet n are ignored, since you arrive and stop.', 'A long run of consecutive blocked seconds makes you wait through all of them.'],
    mistakes: ['Applying the wait at the destination planet n, which delays the answer for no reason.', 'Waiting on arrival instead of on departure, or forgetting the wait at planet 1 at second 0.', 'Scanning the blocked list from the start for every second: with 10^5 seconds per planet use a pointer or a binary search.', 'Treating gates as one-way.'],
    hints: ['If you reach a planet earlier, can you ever be forced to leave it later?', 'Which classic algorithm needs exactly that property to be correct?', 'Where exactly does the waiting happen: when you arrive, or when you depart?'],
    interview: 'Name it as Dijkstra on a time-dependent graph and justify it with the FIFO (no overtaking) property. Mention lazy deletion in the heap, and that the waiting scan should use the sorted list (binary search or a moving pointer) because the original limits are large.',
  },
  examples: [
    { name: 'Waiting pays off', raw: { n: '5', stargates: '1 2 2\n1 3 7\n2 3 1\n3 5 4\n2 4 3\n4 5 6', time: '0\n3 4\n-\n-\n0 1 2' }, why: 'You wait at planet 1 until second 1 and at planet 2 until second 5, reach planet 3 at 6 (better than the direct gate\'s 8) and planet 5 at 10.' },
    { name: 'Unreachable', raw: { n: '3', stargates: '1 2 5', time: '-\n-\n-' }, why: 'No gate touches planet 3, so the answer is -1.' },
    { name: 'Destination blocks ignored', raw: { n: '2', stargates: '1 2 4', time: '-\n4' }, why: 'Planet 2 is blocked at second 4, the moment you arrive, but you do not leave it: the answer is 4.' },
    { name: 'No stargates', raw: { n: '2', stargates: '', time: '-\n-' }, why: 'With no gates at all planet 2 is never reached: -1.' },
    { name: 'A busy hub', raw: { n: '6', stargates: '1 2 1\n1 3 1\n1 4 1\n1 5 1\n2 6 9\n3 6 7\n4 6 5\n5 6 3', time: '0 1\n-\n-\n-\n2 3 4\n-' }, why: 'Every route goes through a gate from planet 1, which is blocked at seconds 0 and 1. The quickest road is via planet 4 (arrive 3, leave 3, reach 6 at 8); via planet 5 the shorter gate is cancelled out by waiting through seconds 3 and 4, which also gives 8.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 2, 3) : randInt(rand, 4, MAX_N);
    const all: number[][] = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) all.push([a, b]);
    const want = randInt(rand, 0, Math.min(MAX_GATES, all.length));
    const lines: string[] = [];
    for (let k = 0; k < want && all.length > 0; k++) {
      const [pair] = all.splice(randInt(rand, 0, all.length - 1), 1);
      lines.push(`${S(pair?.[0] ?? 1)} ${S(pair?.[1] ?? 2)} ${S(randInt(rand, 1, MAX_W))}`);
    }
    const time: string[] = [];
    for (let p = 1; p <= n; p++) {
      const secs: number[] = [];
      for (let s = 0; s <= 14 && secs.length < MAX_BLOCKED; s++) if (rand() < 0.2) secs.push(s);
      time.push(secs.length === 0 ? '-' : secs.map((x) => S(x)).join(' '));
    }
    return { n: S(n), stargates: lines.join('\n'), time: time.join('\n') };
  },
});
