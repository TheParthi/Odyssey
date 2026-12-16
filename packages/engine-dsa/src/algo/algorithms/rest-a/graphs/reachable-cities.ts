import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Road = [number, number];

interface In {
  readonly n: number;
  readonly start: number;
  readonly edges: Road[];
}

const header = solveNote(
  'returns every city reachable from start along one-way roads (start included), in increasing order',
  'n, the number of cities, start, the starting city, and edges, the one-way roads [from, to]',
  'A plain function over arrays indexed by city; nothing needs a class.',
  'Reachability questions: which pages a link crawler can reach, which modules an import can pull in.',
);

const MAX_N = 8;
const MAX_M = 12;

const flags = (x: unknown): number[] => (Array.isArray(x) ? x.flatMap((b, i) => (b === true ? [i] : [])) : []);

function picture(v: Vars, input: In): Viz {
  const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const head = typeof v['head'] === 'number' ? v['head'] : 0;
  const settled = flags(v['seen']);
  let current: number | null = null;
  if (typeof v['u'] === 'number') current = v['u'];
  else if (typeof v['c'] === 'number' && v['c'] < input.n) current = v['c'];
  const edge: readonly [number, number] | null = typeof v['u'] === 'number' && typeof v['v'] === 'number' ? [v['u'], v['v']] : null;
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b]) => ({ u: a, v: b, w: 1 })),
    directed: true,
    current,
    settled,
    frontier: Array.isArray(v['queue']) ? queue.slice(head).map(S) : settled.map(S),
    frontierLabel: Array.isArray(v['queue']) ? 'cities reached whose roads are still to be followed, first in line first' : 'cities reached so far (each pass tries every road again)',
    dist: Array.from({ length: input.n }, (_, i): number | null => (settled.includes(i) ? 0 : null)),
    edge,
    treeEdges: [],
  };
}

export const reachableCities = problem<In, number[]>({
  id: 'reachable-cities',
  title: 'Reachable Cities',
  source: restCredit(1463, 'Reachable cities', [tufPage('reachable-cities', 'Reachable cities')]),
  family: 'graph',
  catalogueIds: ['t1463'],
  fields: [
    { name: 'n', label: 'Cities n', hint: 'A whole number from 1 to 8; cities are 0 to n - 1.' },
    { name: 'start', label: 'Start city', hint: 'A city id from 0 to n - 1.' },
    { name: 'edges', label: 'One-way roads', hint: 'One road per line, "from to". Up to 12 roads. May be empty.' },
  ],
  limits: 'n from 1 to 8 and up to 12 roads. The original allows n up to 10⁵ and up to 2 × 10⁵ roads, which is why the answer must be linear in n + m there.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const start = intValue(raw['start'], 'start', 0, n.input - 1);
    if (!start.ok) return start;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_M, maxW: 1 });
    if (!e.ok) return e;
    return { ok: true, input: { n: n.input, start: start.input, edges: e.input.map(({ u, v }): Road => [u, v]) } };
  },
  oracle({ n, start, edges }) {
    const reach: boolean[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j): boolean => i === j));
    for (const [a, b] of edges) {
      const row = reach[a];
      if (row !== undefined) row[b] = true;
    }
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const ri = reach[i];
          if (ri !== undefined && ri[k] === true && reach[k]?.[j] === true) ri[j] = true;
        }
      }
    }
    return (reach[start] ?? []).flatMap((ok, j) => (ok ? [j] : []));
  },
  format: (o) => o.map(S).join(' '),
  pic: picture,
  brute: {
    name: 'Sweep all roads until nothing new is reached',
    idea: 'Mark start as reached. Then sweep the whole road list: any road from a reached city to an unreached one marks its end. Repeat sweeps until a sweep marks nothing new. Each sweep adds at least one city, so there are at most n sweeps of m roads.',
    watch: ['seen', 'changed', 'u', 'v', 'result', 'c'],
    listing: `function solve({ n, start, edges }) {
  const seen = new Array(n).fill(false);
  seen[start] = true;
  let changed = true;
  while (changed) {
    changed = false;
    for (const [u, v] of edges) {
      if (seen[u] && !seen[v]) {
        seen[v] = true;
        changed = true;
      }
    }
  }
  const result = [];
  for (let c = 0; c < n; c++) {
    if (seen[c]) {
      result.push(c);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates seen, false for every city.', 'seen[c] records whether c has been reached from start.', 'new Array(n).fill(false) makes one flag per city.', 'A Set of reached cities would also work but an array is indexed directly.', 'Marking which nodes a search has reached.'),
      N(3, 'Marks the start city as reached.', 'Following zero roads counts, so start is always in the answer.', 'Sets its flag to true.', 'Adding start at the end instead is easy to forget.', 'Seeding a reachability search.'),
      N(4, 'Sets changed to true so the first sweep runs.', 'The loop repeats only while the last sweep found something new.', 'A plain boolean.', 'A for loop of exactly n sweeps also works but wastes sweeps.', 'Repeating until a fixed point.'),
      N(5, 'Sweeps again while the previous sweep reached a new city.', 'If a full sweep reaches nobody new, no later sweep can either.', 'Reads changed, which the body resets and may set again.', 'Stopping after one sweep misses cities whose roads come earlier in the list.', 'Iterating to a fixed point.'),
      N(6, 'Resets changed before this sweep.', 'Only a new city found during this sweep should cause another one.', 'A plain assignment to false.', 'Counting new cities per sweep gives the same signal.', 'Detecting progress in one pass.'),
      N(7, 'Takes every road u → v in list order.', 'Any road leaving a reached city may extend the reached set.', 'Destructures each road into u and v.', 'Grouping roads by start city would avoid rereading useless roads.', 'Relaxing every edge in a sweep.'),
      N(8, 'Checks: u is reached and v is not yet.', 'Only then does this road reach a new city.', 'Two flag lookups joined by &&.', 'Checking only seen[u] would keep reporting progress forever.', 'Spreading a mark along an edge.'),
      N(9, 'Marks v as reached.', 'v can be reached by going to u, then along this road.', 'Sets the flag to true.', 'Recording the road used would allow printing the route.', 'Extending a reachable set.'),
      N(10, 'Notes that this sweep made progress.', 'Another sweep is needed, since roads from v may come earlier in the list.', 'Sets changed to true.', 'Restarting the sweep immediately also works but rereads more roads.', 'Detecting progress in one pass.'),
      N(14, 'Starts the empty answer list, result.', 'The reached cities are collected in increasing id order.', 'An empty array of city ids.', 'Collecting in reach order would need a sort.', 'Turning flags into a list.'),
      N(15, 'Checks every city c in increasing order.', 'Walking ids upwards produces the sorted answer for free.', 'c runs from 0 to n - 1.', 'Sorting a list of reached cities would cost O(k log k).', 'Listing flagged items in order.'),
      N(16, 'Checks whether c was reached.', 'Only reached cities belong in the answer.', 'Reads the flag for this city.', 'filter over the ids does the same in one line.', 'Selecting flagged items.'),
      N(17, 'Adds c to the answer.', 'c is reachable from start.', 'push keeps the order of c, which is increasing.', 'Writing into a preallocated array needs a counter.', 'Collecting results in order.'),
      N(20, 'Returns the reachable cities, in increasing order.', 'Every city was checked once.', 'result always contains at least start.', 'Returning the count would answer a different question.', 'The end of a reachability query.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'Each sweep reads all m roads and, except the last, reaches at least one new city, so there are at most n sweeps. Only the n flags are stored.' },
  },
  optimal: {
    name: 'Breadth-first search over an adjacency list',
    idea: 'Group the roads by their starting city. Then walk outwards from start with a queue: take a reached city, follow each of its roads, and queue any city not reached yet. Every city is taken at most once and every road read at most once. Finally list the reached cities by id.',
    watch: ['adj', 'c', 'u', 'v', 'seen', 'queue', 'head', 'result'],
    listing: `function solve({ n, start, edges }) {
  const adj = [];
  for (let c = 0; c < n; c++) {
    adj.push([]);
  }
  for (const [u, v] of edges) {
    adj[u].push(v);
  }
  const seen = new Array(n).fill(false);
  seen[start] = true;
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head];
    head++;
    for (const v of adj[u]) {
      if (!seen[v]) {
        seen[v] = true;
        queue.push(v);
      }
    }
  }
  const result = [];
  for (let c = 0; c < n; c++) {
    if (seen[c]) {
      result.push(c);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts adj, one list of outgoing roads per city.', 'The walk needs the roads leaving a city without scanning the whole road list.', 'An array of lists, one per city id.', 'A Map from city to list works but an array is indexed directly.', 'Building an adjacency list.'),
      N(3, 'Creates one list per city c.', 'Cities with no outgoing roads still need an (empty) list.', 'c runs from 0 to n - 1.', 'Array.from with a factory does the same.', 'Allocating an adjacency list.'),
      N(4, 'Adds an empty list for city c.', 'Each city\'s outgoing destinations are appended here.', 'push adds a new empty array.', 'fill([]) would make all cities share one list.', 'Allocating an adjacency list.'),
      N(6, 'Reads each road u → v once.', 'Every road must be filed under its starting city.', 'Destructures the pair.', 'Reading the roads during the walk would rescan them each time.', 'Building graph structure from an edge list.'),
      N(7, 'Files v under u.', 'Roads are one-way, so only u\'s list gets v.', 'push appends v to adj[u].', 'Also adding u to adj[v] would make roads two-way.', 'Recording a directed edge.'),
      N(9, 'Creates seen, false for every city.', 'Each city must be queued at most once.', 'One flag per city.', 'Checking queue.includes(v) would cost O(n) each time.', 'The visited set of a graph search.'),
      N(10, 'Marks start as reached.', 'Zero roads counts, so start is always in the answer.', 'Sets its flag to true before the walk.', 'Marking on removal instead lets a city be queued twice.', 'Seeding a graph search.'),
      N(11, 'Puts start in the queue.', 'The walk spreads outwards from start.', 'A plain array used as a queue.', 'A stack (depth-first) would reach the same set.', 'Starting a breadth-first search.'),
      N(12, 'Sets head, the queue position of the next city to take.', 'Reading by index avoids shift(), which moves every element.', 'head starts at 0 and only grows.', 'shift() is O(n) per call.', 'A queue from an array and a read index.'),
      N(13, 'Continues while some queued city has not been taken.', 'When head reaches the end, no new city can be reached.', 'Compares head with the queue length, which may grow.', 'A recursive depth-first search ends the same way.', 'The main loop of a breadth-first search.'),
      N(14, 'Takes the next city u.', 'All roads out of u must be followed.', 'Reads queue[head].', 'Taking from the end would make it depth-first, also correct.', 'Taking the front of a queue.'),
      N(15, 'Moves head past u.', 'u will never be taken again.', 'A plain increment.', 'shift() removes it instead, at a higher cost.', 'Advancing a queue\'s read index.'),
      N(16, 'Follows each road from u to a city v.', 'Each such v is reachable through u.', 'for … of walks adj[u], only u\'s own roads.', 'Scanning every road here would make the search O(n · m).', 'Expanding a node in a graph search.'),
      N(17, 'Checks whether v is new.', 'A city already reached (or queued) must not be queued again, or cycles loop forever.', 'Reads the flag for this city.', 'Dropping the check makes a cycle of roads never end.', 'The visited test of a graph search.'),
      N(18, 'Marks v as reached.', 'Marking when queuing guarantees each city enters the queue once.', 'Sets the flag to true.', 'Marking when taken would let duplicates into the queue.', 'Marking on discovery in BFS.'),
      N(19, 'Queues v so its roads get followed later.', 'Cities beyond v are reachable too.', 'push adds v at the back.', 'Calling a recursive visit(v) is the depth-first version.', 'Growing the frontier of a search.'),
      N(23, 'Starts the empty answer list, result.', 'Reached cities are listed in increasing id order, not in visiting order.', 'An empty array of city ids.', 'Sorting the queue would also work, at O(k log k).', 'Turning flags into a sorted list.'),
      N(24, 'Checks every city c in increasing order.', 'Walking ids upwards gives the sorted answer without a sort.', 'c runs from 0 to n - 1.', 'queue.slice().sort((a, b) => a - b) is the alternative.', 'Listing flagged items in order.'),
      N(25, 'Checks whether c was reached.', 'Only reached cities belong in the answer.', 'Reads the flag for this city.', 'filter over the ids does the same in one line.', 'Selecting flagged items.'),
      N(26, 'Adds c to the answer.', 'c is reachable from start.', 'push keeps the increasing order.', 'Writing by index needs a separate counter.', 'Collecting results in order.'),
      N(29, 'Returns the reachable cities, in increasing order.', 'Every city was checked once.', 'result always contains at least start.', 'Returning the queue would give visiting order, not id order.', 'The end of a reachability query.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Building the lists reads every road once; the walk takes each city at most once and reads each road at most once; listing the answer checks n flags. The lists hold m entries, the flags and queue n.' },
  },
  teaching: {
    statement: 'There are n cities, numbered 0 to n - 1, joined by one-way roads given as pairs [from, to]. Starting in city start, you may follow any number of roads, including none. Return every city you can end up in, in increasing order. The start city is always included.',
    inputFormat: 'n: the number of cities. start: the starting city. edges: one road per line, "from to" (may be empty).',
    outputFormat: 'The reachable city ids in increasing order, separated by spaces.',
    intuition: 'Reachability spreads: if you can reach u and there is a road u → v, you can reach v. A search that keeps a "reached" flag per city and follows each road out of every newly reached city finds the whole set, touching each city and road once.',
    bruteForce: 'Sweep all roads repeatedly, marking the end of any road whose start is reached, until a sweep changes nothing: O(n · m).',
    optimal: 'Build an adjacency list, then BFS (or DFS) from start with a visited array; list the visited ids in order: O(n + m).',
    edgeCases: ['n = 1: the answer is just [0].', 'No roads: only the start city is reachable.', 'Roads leading into start but none out of it: the answer is just start.', 'A cycle of roads: the visited flags stop the search from looping.', 'At the original sizes (10⁵ cities, 2 × 10⁵ roads), the O(n · m) sweep is far too slow.'],
    mistakes: ['Treating roads as two-way, which reaches cities that cannot actually be reached.', 'Forgetting to include start itself.', 'Returning cities in visiting order instead of increasing order.', 'Marking a city only when it is taken from the queue, so it can be queued many times.'],
    hints: ['If you know u is reachable, which other cities become reachable at once?', 'How can you avoid scanning the whole road list every time you take a city?'],
    interview: 'Confirm the roads are one-way and that start counts. Present BFS or DFS with a visited array over an adjacency list, O(n + m), and mention iterative over recursive DFS for 10⁵ nodes to avoid deep call stacks. The output order is by id, so scan the flags at the end rather than sorting.',
  },
  examples: [
    { name: 'A cycle and a dead end', raw: { n: '6', start: '2', edges: '2 4\n4 1\n1 2\n1 5\n0 2\n3 0' }, why: 'From 2 the roads loop 2 → 4 → 1 → 2 and branch to 5; cities 0 and 3 only have roads leading into the loop, so they are not reachable. Answer: 1 2 4 5.' },
    { name: 'One city, no roads', raw: { n: '1', start: '0', edges: '' }, why: 'The smallest input: zero roads still reach the start, so the answer is 0.' },
    { name: 'Roads only point inwards', raw: { n: '4', start: '3', edges: '0 3\n1 3\n2 1' }, why: 'Every road ends at or near city 3 but none leaves it, so only 3 is reachable.' },
    { name: 'Roads listed backwards', raw: { n: '5', start: '0', edges: '3 4\n2 3\n1 2\n0 1' }, why: 'A chain given in reverse order: each sweep of the brute force reaches only one new city, so it needs five sweeps; BFS still reaches all five cities once each.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const start = randInt(rand, 0, n - 1);
    const m = randInt(rand, 0, rand() < 0.3 ? 3 : MAX_M);
    const roads: string[] = [];
    for (let k = 0; k < m; k++) roads.push(`${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))}`);
    return { n: S(n), start: S(start), edges: roads.join('\n') };
  },
});
