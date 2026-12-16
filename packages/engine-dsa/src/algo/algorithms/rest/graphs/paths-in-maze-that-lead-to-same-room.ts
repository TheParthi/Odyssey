import type { Viz } from '../../../types.js';
import { type GraphIn, graphInput, graphViz, randomGraph } from '../../graph/kit.js';
import { N, doocs, leetcode, problem, restCredit, solveNote, tufPage } from '../kit.js';

const io = graphInput({ maxN: 7, maxEdges: 12, directed: false, minN: 2 });

const header = solveNote(
  'returns how many different cycles of exactly three rooms the maze contains (its triangles)',
  'n (the room count) and edges (the corridors as [u, v] pairs)',
  'A plain function; the corridor structure is built inside it from the edge list.',
  'Measuring how "clustered" a network is: triangles in a friendship or road graph.',
);

const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: GraphIn): Viz {
  const a = at(v['a']) ?? at(v['u']);
  const b = at(v['b']) ?? at(v['v']);
  const c = at(v['c']) ?? at(v['w']);
  const settled = [a, b, c].filter((x): x is number => x !== null);
  return graphViz(input.n, input.edges, {
    current: a,
    settled,
    edge: a !== null && b !== null ? [a, b] : null,
    frontier: settled,
    frontierLabel: 'Rooms being tried',
  });
}

export const pathsInMazeThatLeadToSameRoom = problem<GraphIn, number>({
  id: 'paths-in-maze-that-lead-to-same-room',
  title: 'Paths in Maze That Lead to Same Room',
  source: restCredit(686, 'Paths in Maze That Lead to Same Room', [
    tufPage('paths-in-maze-that-lead-to-same-room', 'Paths in Maze That Lead to Same Room'),
    doocs(2077, 'Paths in Maze That Lead to Same Room'),
    leetcode('paths-in-maze-that-lead-to-same-room', 2077, 'Paths in Maze That Lead to Same Room'),
  ]),
  family: 'graph',
  catalogueIds: ['t0686'],
  fields: io.fields,
  limits: '2–7 rooms numbered 0 to n − 1, 0–12 two-way corridors, no corridor from a room to itself and none repeated. (The original numbers rooms 1 to n, allows up to 1000 rooms and 50,000 corridors, and has at least one corridor; zero corridors is allowed here too.)',
  parse: io.parse,
  oracle({ n, edges }) {
    const key = (x: number, y: number): string => `${String(Math.min(x, y))}-${String(Math.max(x, y))}`;
    const has = new Set(edges.map(([x, y]) => key(x, y)));
    const found = new Set<string>();
    for (const [x, y] of edges) {
      for (let z = 0; z < n; z++) {
        if (z !== x && z !== y && has.has(key(x, z)) && has.has(key(y, z))) found.add([x, y, z].sort((p, q) => p - q).join(','));
      }
    }
    return found.size;
  },
  format: (o) => String(o),
  pic,
  brute: {
    name: 'Test every group of three rooms',
    idea: 'Write the corridors into an n × n yes/no table. Then try every group of three rooms a < b < c and count the groups where all three pairs are joined: each such group is exactly one three-room cycle.',
    watch: ['joined', 'u', 'v', 'a', 'b', 'c', 'count'],
    listing: `function solve({ n, edges }) {
  const joined = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const [u, v] of edges) {
    joined[u][v] = true;
    joined[v][u] = true;
  }
  let count = 0;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        if (joined[a][b] && joined[b][c] && joined[a][c]) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Builds an n × n table of false values called joined.', 'The brute force needs to ask "is there a corridor between x and y?" in one step.', 'Array.from makes n separate rows, each a new array of n false values.', 'Neighbour lists are smaller, but checking one pair in them means scanning a list.', 'An adjacency matrix: small dense graphs where pair checks dominate.'),
      N(3, 'Walks the corridors in the order they were typed.', 'Every corridor must be written into the table before any group is tested.', 'Destructuring names the two rooms of each corridor u and v.', 'Reading the corridors lazily while testing would repeat the scan for every group.', 'Loading an edge list into a graph structure.'),
      N(4, 'Marks the corridor from u to v.', 'The table must answer true for this pair.', 'Sets joined[u][v] to true.', 'Storing only the smaller-to-larger direction would halve the writes but complicate every check.', 'Filling an adjacency matrix.'),
      N(5, 'Marks the same corridor from v to u.', 'Corridors are two-way, so the table is symmetric.', 'Sets joined[v][u] to true, the mirror cell.', 'A directed maze would leave this line out.', 'Any undirected relation stored as a matrix.'),
      N(7, 'Starts the triangle counter at 0.', 'Each group that passes the test adds exactly one.', 'A plain number that only grows.', 'Collecting the groups in a list would let you print them, at extra memory.', 'Counting matches during an exhaustive search.'),
      N(8, 'Picks the smallest room of the group, a.', 'Every three-room cycle has a smallest room, so every cycle is reached once.', 'a runs from 0 up to n − 1.', 'Letting a, b, c run freely would count each cycle six times (once per ordering).', 'The outer loop of choosing 3 out of n.'),
      N(9, 'Picks the middle room b, larger than a.', 'Keeping a < b < c names each group of three exactly once.', 'b starts just after a.', 'Starting b at 0 needs a division by 6 at the end and invites off-by-one slips.', 'Enumerating combinations without repeats.'),
      N(10, 'Picks the largest room c, larger than b.', 'The third member of the group, again in increasing order.', 'c starts just after b.', 'Only rooms adjacent to both a and b matter; the optimal version uses that to skip the rest.', 'Enumerating combinations without repeats.'),
      N(11, 'Checks that all three pairs a-b, b-c and a-c are joined.', 'Three rooms form a cycle of length three exactly when every pair has a corridor.', 'Three table reads joined with &&, which stops at the first false one.', 'Testing a-b before entering the c loop would prune many groups early.', 'Testing whether a small set of nodes is fully connected (a clique).'),
      N(12, 'Counts this group as one three-room cycle.', 'All three corridors exist, so a → b → c → a is a cycle.', 'count grows by one.', 'Pushing [a, b, c] to a list would record which cycle it was.', 'Counting matches.'),
      N(17, 'Returns the number of three-room cycles.', 'Every group of three has been tested once.', 'count holds the total.', 'Returning the list of groups would answer "which ones", a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'The three loops test n(n − 1)(n − 2)/6 groups; the yes/no table holds n² cells.' },
  },
  optimal: {
    name: 'Point corridors upward and close each pair of steps',
    idea: 'Store each corridor only from its smaller room to its larger room. A triangle a < b < c is then exactly a step a → b, a step b → c, and a direct step a → c. For every two-step walk u → v → w, check with a set whether u → w exists too.',
    watch: ['up', 'u', 'v', 'w', 'count'],
    listing: `function solve({ n, edges }) {
  const up = Array.from({ length: n }, () => new Set());
  let u = -1;
  let v = -1;
  let w = -1;
  let count = 0;
  for ([u, v] of edges) {
    up[Math.min(u, v)].add(Math.max(u, v));
  }
  for (u = 0; u < n; u++) {
    for (v of up[u]) {
      for (w of up[v]) {
        if (up[u].has(w)) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates one empty set per room for its "upward" neighbours.', 'Each room will hold only the neighbours with a larger number.', 'Array.from makes n separate Set objects.', 'Storing both directions would find every triangle several times over.', 'Orienting an undirected graph to count each pattern once.'),
      N(3, 'Declares u, the first (smallest) room of a walk.', 'The loops below reuse it, and the trace can show it at every step.', 'Starts at -1, meaning "none yet".', 'A for (const …) form would hide u between loops.', 'Keeping loop variables visible for tracing.'),
      N(4, 'Declares v, the middle room of a walk.', 'Paired with u for each corridor read and each first step.', 'Starts at -1, meaning "none yet".', 'Same choice as for u above.', 'Keeping loop variables visible for tracing.'),
      N(5, 'Declares w, the last room of a two-step walk.', 'The innermost loop assigns each candidate to it.', 'Starts at -1, meaning "none yet".', 'Same choice as for u above.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Starts the triangle counter at 0.', 'Each closed walk found adds exactly one.', 'A plain number that only grows.', 'Collecting triples instead would list the cycles.', 'Counting pattern matches in a graph.'),
      N(7, 'Reads each corridor into u and v.', 'Every corridor has to be stored once, pointing upward.', 'Destructuring assigns into the existing u and v.', 'Typed order does not matter here, since sets are only asked "has".', 'Loading an edge list.'),
      N(8, 'Stores the corridor from its smaller room to its larger room.', 'A triangle a < b < c then has exactly one way to be walked upward: a → b → c plus a → c.', 'Math.min picks the owner set, Math.max the value added.', 'Keeping both directions and dividing the count by 3 also works but does triple the work.', 'Orienting edges low-to-high to avoid double counting.'),
      N(10, 'Tries every room u as the smallest room of a triangle.', 'Every triangle has a smallest room, so it is met from there exactly once.', 'u runs from 0 to n − 1.', 'Looping over corridors instead gives the same walks in a different order.', 'The outer loop of triangle counting.'),
      N(11, 'Steps from u to each larger neighbour v.', 'v is the candidate middle room of the triangle.', 'for…of over the set up[u].', 'Visiting all neighbours, not only larger ones, would revisit each triangle.', 'Expanding a node\'s neighbours.'),
      N(12, 'Steps on from v to each larger neighbour w.', 'u → v → w is a walk through three increasing rooms; only the closing corridor is missing.', 'for…of over the set up[v].', 'Intersecting up[u] and up[v] directly is the same idea written as a set intersection.', 'Two-step walks: friends of friends.'),
      N(13, 'Checks whether u also has a corridor straight to w.', 'If so, u, v and w are pairwise joined: a three-room cycle.', 'Set.has answers in constant time on average.', 'Scanning a plain neighbour list would cost its length per check.', 'Closing a two-step walk into a triangle.'),
      N(14, 'Counts this triangle.', 'u < v < w, so this cycle is met exactly once in the whole search.', 'count grows by one.', 'Recording [u, v, w] would list the cycles.', 'Counting matches.'),
      N(19, 'Returns the number of three-room cycles.', 'Every upward two-step walk has been checked.', 'count holds the total.', 'Returning nothing and printing would lose the value for the caller.', 'The end of a triangle count.'),
    ],
    complexity: { time: 'O(n + m · d)', space: 'O(n + m)', reason: 'Each upward corridor u → v leads to at most d further steps (d = the largest number of upward neighbours), each checked in O(1); the sets hold each corridor once. Ordering rooms by degree instead of number bounds this by O(m√m).' },
  },
  teaching: {
    statement: 'A maze has n rooms joined by two-way corridors. A "confusion" is a walk that leaves a room, passes exactly two other rooms and comes back to the start: a cycle of length three. Two such walks are the same if they use the same three rooms. Return how many different three-room cycles the maze has.',
    inputFormat: 'n: the number of rooms (2 to 7 here, numbered 0 to n − 1). edges: corridors like 0-1, 1-2, each joining two different rooms, none repeated.',
    outputFormat: 'One whole number: how many different groups of three rooms are pairwise joined (0 if none).',
    intuition: 'A three-room cycle is just three rooms that are all joined to each other. To count each one once, always meet it from its smallest room, step up to the middle room, step up to the largest, and check that the smallest and largest are directly joined.',
    bruteForce: 'Fill an n × n yes/no table and test all n(n − 1)(n − 2)/6 groups of three rooms: O(n³) time and O(n²) memory.',
    optimal: 'Store each corridor once, from smaller to larger room, in sets. For every upward two-step walk u → v → w, check u → w with a set lookup: O(n + m · d), and O(m√m) if rooms are ranked by degree.',
    edgeCases: ['A single corridor → no cycle can form: 0.', 'No corridors at all → 0.', 'A cycle of four rooms has no three-room cycle inside it unless a diagonal exists.', 'Every pair joined (a complete maze of n rooms) → n(n − 1)(n − 2)/6 cycles.'],
    mistakes: ['Counting each triangle six (or three) times by not fixing an order of the rooms.', 'Counting longer cycles too; only cycles of exactly three rooms count.', 'Forgetting that a corridor works in both directions when building the table.'],
    hints: ['Three rooms form such a cycle exactly when what is true of every pair among them?', 'How can you make sure each group of three is found from only one of its rooms?', 'Given rooms u and v that are joined, which rooms w close the triangle?'],
    interview: 'Restate it as "count triangles in an undirected graph". Give the O(n³) triple loop first, then orient edges from low to high and intersect neighbour sets; mention degree ordering for the O(m√m) bound when n is large.',
  },
  examples: [
    { name: 'Two triangles sharing a corridor', raw: { n: '5', edges: '0-2, 2-4, 4-0, 2-3, 3-4, 1-3' }, why: 'Rooms {0, 2, 4} and {2, 3, 4} are both triangles and share the corridor 2-4; room 1 hangs off the side. Answer 2.' },
    { name: 'A single corridor', raw: { n: '2', edges: '1-0' }, why: 'The smallest case: one corridor cannot close any cycle, so the answer is 0.' },
    { name: 'A four-room ring', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0' }, why: 'The ring is a cycle of length four, not three, so it does not count: 0.' },
    { name: 'Every pair joined', raw: { n: '4', edges: '0-1, 0-2, 0-3, 1-2, 1-3, 2-3' }, why: 'Four rooms all joined give 4 choose 3 = 4 three-room cycles.' },
  ],
  generate(rand) {
    return randomGraph(rand, { minN: 2, maxN: 7, maxEdges: 12, density: 0.25 + rand() * 0.5 });
  },
});
