import type { Parsed, Viz } from '../../../types.js';
import { type Edge, edgeText, graphInput, graphViz, randInt, trueAt } from '../../graph/kit.js';
import { N, S, doocs, intValue, leetcode, problem, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly source: number;
  readonly destination: number;
}

const MAX_N = 7;
const MAX_E = 12;
const io = graphInput({ maxN: MAX_N, maxEdges: MAX_E, directed: true });

const header = solveNote(
  'returns true when every walk out of source is finite and stops at destination, false otherwise',
  'n, edges (directed [from, to] pairs), source and destination',
  'A plain function with one nested recursive helper, walk, that explores from a node.',
  'Checking that every route through a workflow or state machine ends in the one allowed final state.',
);

const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const flags = Array.isArray(v['onPath']) ? (v['onPath'] as unknown[]).map((f) => f === true) : null;
  const state = Array.isArray(v['state']) ? (v['state'] as unknown[]) : null;
  const x = at(v['x']);
  const y = at(v['y']);
  const path = flags !== null ? trueAt(flags) : state !== null ? state.flatMap((s, i) => (s === 1 ? [i] : [])) : [];
  const done = state !== null ? state.flatMap((s, i) => (s === 2 ? [i] : [])) : [];
  return graphViz(input.n, input.edges, {
    directed: true,
    current: x,
    settled: done,
    frontier: path,
    frontierLabel: 'On the current path',
    edge: x !== null && y !== null ? [x, y] : null,
    dist: Array.from({ length: input.n }, (_, i) => (i === input.destination ? 0 : null)),
  });
}

export const allPathsFromSourceLeadToDestination = problem<In, boolean>({
  id: 'all-paths-from-source-lead-to-destination',
  title: 'All Paths from Source Lead to Destination',
  source: restCredit(728, 'All Paths from Source Lead to Destination', [
    tufPage('all-paths-from-source-lead-to-destination', 'All Paths from Source Lead to Destination'),
    doocs(1059, 'All Paths from Source Lead to Destination'),
    leetcode('all-paths-from-source-lead-to-destination', 1059, 'All Paths from Source Lead to Destination'),
  ]),
  family: 'graph',
  catalogueIds: ['t0728'],
  fields: [
    ...io.fields,
    { name: 'source', label: 'Source', hint: 'The start node, from 0 to n − 1.' },
    { name: 'destination', label: 'Destination', hint: 'The node every walk must end at, from 0 to n − 1. It may equal the source.' },
  ],
  limits: `1–${S(MAX_N)} nodes, 0–${S(MAX_E)} directed edges. Self-loops and repeated edges are refused here so every picture is unambiguous; a two-node cycle a-b, b-a shows the same "endless walk" case a self-loop would. (The original allows 10^4 nodes and edges, and does allow self-loops and repeated edges.)`,
  parse(raw): Parsed<In> {
    const g = io.parse(raw);
    if (!g.ok) return g;
    const s = intValue(raw['source'], 'source', 0, g.input.n - 1);
    if (!s.ok) return s;
    const d = intValue(raw['destination'], 'destination', 0, g.input.n - 1);
    if (!d.ok) return d;
    return { ok: true, input: { n: g.input.n, edges: g.input.edges, source: s.input, destination: d.input } };
  },
  oracle({ n, edges, source, destination }) {
    const out = Array.from({ length: n }, () => [] as number[]);
    for (const [a, b] of edges) out[a]?.push(b);
    const reach = new Set<number>([source]);
    const todo = [source];
    while (todo.length > 0) {
      const a = todo.pop() as number;
      for (const b of out[a] ?? []) {
        if (!reach.has(b)) {
          reach.add(b);
          todo.push(b);
        }
      }
    }
    for (const a of reach) if ((out[a] ?? []).length === 0 && a !== destination) return false;
    const indeg = new Map<number, number>([...reach].map((a) => [a, 0]));
    for (const a of reach) for (const b of out[a] ?? []) indeg.set(b, (indeg.get(b) ?? 0) + 1);
    const ready = [...reach].filter((a) => indeg.get(a) === 0);
    let removed = 0;
    while (ready.length > 0) {
      const a = ready.pop() as number;
      removed += 1;
      for (const b of out[a] ?? []) {
        indeg.set(b, (indeg.get(b) ?? 0) - 1);
        if (indeg.get(b) === 0) ready.push(b);
      }
    }
    return removed === reach.size;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic,
  brute: {
    name: 'Follow every path one by one',
    idea: 'Walk every path out of source with plain backtracking, keeping only the nodes of the current path. A path that dies at a node other than destination, or that steps back onto its own path (and so could loop forever), proves the answer false. Nodes are re-explored every time a new path reaches them, so the work can grow exponentially.',
    watch: ['adj', 'onPath', 'x', 'y'],
    listing: `function solve({ n, edges, source, destination }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
  }
  const onPath = new Array(n).fill(false);
  function walk(x) {
    if (adj[x].length === 0) {
      return x === destination;
    }
    if (onPath[x]) {
      return false;
    }
    onPath[x] = true;
    for (const y of adj[x]) {
      if (!walk(y)) {
        return false;
      }
    }
    onPath[x] = false;
    return true;
  }
  return walk(source);
}`,
    notes: [
      header,
      N(2, 'Creates one empty list of outgoing edges per node.', 'walk needs to list the nodes each node leads to.', 'Array.from with a function makes n separate arrays.', 'An adjacency matrix would cost n² space and n work per node.', 'Turning an edge list into a directed graph.'),
      N(3, 'Walks the edges in the order they were typed.', 'Every edge must be stored before the search starts.', 'Destructuring names the tail u and head v of each edge.', 'Typed order decides which path is tried first; the answer does not depend on it.', 'Loading a directed edge list.'),
      N(4, 'Records v as a node reachable in one step from u.', 'The edges are one-way, so only u\'s list gets v.', 'push appends, keeping typed order.', 'Also adding u to v\'s list would wrongly make the edges two-way.', 'Building directed adjacency lists.'),
      N(6, 'Creates the on-path flags, all false.', 'Stepping onto a node already on the current path means a loop that can be walked forever.', 'new Array(n).fill(false) makes n false values.', 'A "visited ever" flag would be wrong here: reaching a node twice by different paths is fine.', 'Cycle detection by tracking the current path.'),
      N(7, 'Defines walk(x): are all paths from x good?', 'The question for x follows from the same question for each node x leads to.', 'A recursive inner function that can read adj, onPath and destination.', 'An explicit stack of (node, next-edge) pairs would avoid recursion but is harder to read.', 'Recursive depth-first search.'),
      N(8, 'Checks whether x has no outgoing edges.', 'A path stops for good only at such a node.', 'Reads the length of x\'s list.', 'Checking x === destination first would wrongly accept a destination that has outgoing edges.', 'Recognising the end of a path.'),
      N(9, 'Returns whether this dead end is the destination.', 'A path that stops anywhere else breaks the rule.', 'A comparison, true only at destination.', 'Returning true at every dead end would ignore where paths stop.', 'The base case of a path check.'),
      N(11, 'Checks whether x is already on the current path.', 'Coming back to it means a cycle, so an endless walk exists.', 'Reads onPath[x].', 'Counting steps and stopping at n would detect the loop more slowly.', 'Spotting a back edge in depth-first search.'),
      N(12, 'Returns false: a walk can circle forever.', 'An infinite walk never reaches destination, which breaks the rule.', 'Ends this call with false.', 'Ignoring cycles would let an endless loop count as fine.', 'Rejecting cycles in a path check.'),
      N(14, 'Puts x on the current path.', 'Any return to x before it is taken off means a loop.', 'Sets onPath[x] to true.', 'Passing a set of path nodes as an argument works too, with more copying.', 'Backtracking: choose.'),
      N(15, 'Tries each node y that x leads to.', 'Every continuation of the path must also be good.', 'for…of over x\'s outgoing list.', 'Stopping at the first good continuation would answer "some path", not "all paths".', 'Exploring every branch.'),
      N(16, 'Checks whether some path through y is bad.', 'One bad path is enough to make the whole answer false.', 'Calls walk(y) and negates the result.', 'Collecting all results first and checking at the end wastes work.', 'Short-circuiting an "all of them" test.'),
      N(17, 'Returns false at once.', 'There is no need to try the remaining branches.', 'Ends this call with false, which every caller passes up.', 'Setting a flag and continuing would explore pointlessly.', 'Failing fast in a search.'),
      N(20, 'Takes x off the current path.', 'Other paths may reach x later without forming a loop.', 'Sets onPath[x] back to false.', 'Leaving it true would report a cycle that does not exist.', 'Backtracking: un-choose.'),
      N(21, 'Returns true: every path from x is good.', 'All of x\'s continuations returned true.', 'Ends this call with true.', 'Remembering this result for x is exactly the optimal version\'s saving.', 'The success case of a recursive "for all" check.'),
      N(23, 'Starts the check from source and returns its answer.', 'The question is only about paths that begin at source.', 'Calls walk(source).', 'Checking the whole graph would also reject parts source can never reach.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(paths × n)', space: 'O(n + m)', reason: 'Every distinct path from source is walked again from scratch, and there can be exponentially many of them; the lists, flags and call stack take O(n + m).' },
  },
  optimal: {
    name: 'Depth-first search with three colours',
    idea: 'Give each node a state: 0 not seen, 1 on the current path, 2 already proven good. Reaching a 1 node is a cycle (false); reaching a 2 node needs no second look (true). Each node is expanded at most once, so the work is linear.',
    watch: ['adj', 'state', 'x', 'y'],
    listing: `function solve({ n, edges, source, destination }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
  }
  const state = new Array(n).fill(0);
  function walk(x) {
    if (state[x] === 1) {
      return false;
    }
    if (state[x] === 2) {
      return true;
    }
    if (adj[x].length === 0) {
      return x === destination;
    }
    state[x] = 1;
    for (const y of adj[x]) {
      if (!walk(y)) {
        return false;
      }
    }
    state[x] = 2;
    return true;
  }
  return walk(source);
}`,
    notes: [
      header,
      N(2, 'Creates one empty list of outgoing edges per node.', 'walk needs to list the nodes each node leads to.', 'Array.from with a function makes n separate arrays.', 'An adjacency matrix would cost n² space.', 'Turning an edge list into a directed graph.'),
      N(3, 'Walks the edges in the order they were typed.', 'Every edge must be stored before the search starts.', 'Destructuring names the tail u and head v.', 'Typed order only changes which branch is tried first.', 'Loading a directed edge list.'),
      N(4, 'Records v as a node reachable in one step from u.', 'Edges are one-way, so only u\'s list changes.', 'push appends, keeping typed order.', 'Adding u to v\'s list would make the edges two-way.', 'Building directed adjacency lists.'),
      N(6, 'Gives every node state 0, "not seen yet".', 'States 1 and 2 will mark "on the current path" and "proven good".', 'new Array(n).fill(0) makes n zeros.', 'Two boolean arrays (onPath, done) carry the same information.', 'The white/grey/black colouring of depth-first search.'),
      N(7, 'Defines walk(x): are all paths from x good?', 'The answer for x follows from the answers for the nodes it leads to.', 'A recursive inner function reading adj, state and destination.', 'An explicit stack works too and avoids deep recursion for 10^4 nodes.', 'Recursive depth-first search.'),
      N(8, 'Checks whether x is on the current path (state 1).', 'Reaching it again closes a loop, so an endless walk exists.', 'Compares state[x] with 1.', 'Checking for a dead end first would be fine too, since a dead end is never on a loop.', 'Detecting a back edge.'),
      N(9, 'Returns false: a walk can circle forever.', 'An endless walk never stops at destination.', 'Ends this call with false.', 'Ignoring the loop would accept an infinite walk.', 'Rejecting cycles in a path check.'),
      N(11, 'Checks whether x was already proven good (state 2).', 'Its whole future was checked once; checking again cannot change the answer.', 'Compares state[x] with 2.', 'Without this test the search falls back to the brute force\'s repeated work.', 'Memoising results in depth-first search.'),
      N(12, 'Returns true without exploring x again.', 'Every path from x is already known to be good.', 'Ends this call with true.', 'Re-walking x would give the same true, slower.', 'Reusing a stored result.'),
      N(14, 'Checks whether x has no outgoing edges.', 'A path only stops at such a node.', 'Reads the length of x\'s list.', 'Testing x === destination alone would accept a destination with onward edges.', 'Recognising the end of a path.'),
      N(15, 'Returns whether this dead end is the destination.', 'Stopping anywhere else breaks the rule.', 'A comparison, true only at destination.', 'Returning true at every dead end would ignore where paths stop.', 'The base case of a path check.'),
      N(17, 'Marks x as on the current path (state 1).', 'Any return to x before it finishes is a loop.', 'Sets state[x] to 1.', 'Using a separate stack of path nodes would need a search to test membership.', 'Colouring a node grey on entry.'),
      N(18, 'Tries each node y that x leads to.', 'Every continuation must be good for x to be good.', 'for…of over x\'s outgoing list.', 'Stopping at the first good branch would answer "some path" instead.', 'Exploring every branch.'),
      N(19, 'Checks whether some path through y is bad.', 'One bad path makes the whole answer false.', 'Calls walk(y) and negates the result.', 'Collecting every answer before deciding wastes work.', 'Short-circuiting an "all of them" test.'),
      N(20, 'Returns false at once.', 'No other branch can repair a bad path.', 'Ends this call with false, passed up by every caller.', 'Setting a flag and continuing would explore pointlessly.', 'Failing fast in a search.'),
      N(23, 'Marks x as proven good (state 2).', 'All of its paths ended at destination; later visits can stop here.', 'Sets state[x] to 2, which also takes it off the current path.', 'Setting it back to 0, as backtracking does, would lose the proof and repeat work.', 'Colouring a node black on exit.'),
      N(24, 'Returns true: every path from x is good.', 'All of x\'s continuations returned true.', 'Ends this call with true.', 'Returning nothing would make every caller see undefined (false).', 'The success case of a recursive "for all" check.'),
      N(26, 'Starts the check from source and returns its answer.', 'Only paths beginning at source matter.', 'Calls walk(source).', 'Checking all nodes would reject parts that source never reaches.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Each node is expanded at most once (after that it is state 2 or the search has stopped) and each edge is followed at most once from an expanded node. Lists, states and the call stack take O(n + m).' },
  },
  teaching: {
    statement: 'A directed graph has n nodes numbered 0 to n − 1. Decide whether every walk that starts at source, following edges, is sure to end at destination: every walk must stop (no endless loop can be reached) and the only node where a walk can stop is destination, which therefore must have no outgoing edges. Return true or false.',
    inputFormat: 'n: the number of nodes (1 to 7 here). edges: one-way pairs like 0-1 (from 0 to 1), up to 12. source and destination: node numbers from 0 to n − 1.',
    outputFormat: 'true if every walk from source ends at destination, otherwise false.',
    intuition: 'A walk from source can go wrong in only two ways: it reaches a node with no way out that is not destination, or it reaches a loop and can circle forever. A depth-first search finds both: dead ends are its leaves, and a loop shows up as stepping onto a node that is still on the current path.',
    bruteForce: 'Backtrack over every path from source, checking dead ends and loops along the current path. Correct, but a node is re-explored for every path that reaches it, which can be exponential.',
    optimal: 'Colour nodes 0/1/2 (unseen / on the path / proven good). Meeting a 1 node is a loop, meeting a 2 node is already fine, and each node is expanded once: O(n + m) time and space.',
    edgeCases: ['A single node that is both source and destination, with no edges → true.', 'No edges and source ≠ destination → source is itself a dead end: false.', 'destination has an outgoing edge → some walk passes it and stops elsewhere or loops: false.', 'A loop that source cannot reach does not matter (the graph may be disconnected).'],
    mistakes: ['Using a single "visited" flag: a node reached twice by different paths looks like a loop when it is not.', 'Returning true as soon as destination is reached, without checking it has no outgoing edges.', 'Forgetting that a loop anywhere reachable from source already makes the answer false.'],
    hints: ['In how many different ways can a walk from source fail to end at destination?', 'How does depth-first search tell "I am inside a loop" apart from "I met this node on another branch"?', 'Once a node is known to be fine, do you ever need to look at it again?'],
    interview: 'State the two failure modes (wrong dead end, reachable cycle) before coding. Then give three-colour DFS in O(n + m); mention an iterative version for deep graphs, and that a reverse topological sort from destination is another way to prove it.',
  },
  examples: [
    { name: 'Two branches that meet again', raw: { n: '5', edges: '0-1, 0-3, 1-3, 3-4, 1-2, 2-4', source: '0', destination: '4' }, why: 'Every walk ends at 4. Node 3 is reached twice (via 1 and straight from 0); the second time it is already proven good, so the answer is true.' },
    { name: 'A loop on the way', raw: { n: '4', edges: '0-1, 1-2, 2-1, 2-3', source: '0', destination: '3' }, why: 'Walks can circle 1 → 2 → 1 forever, so the answer is false even though 3 is reachable.' },
    { name: 'A wrong dead end', raw: { n: '4', edges: '2-0, 2-1, 0-3', source: '2', destination: '3' }, why: 'The walk 2 → 1 stops at 1, which is not the destination: false.' },
    { name: 'One node, no edges', raw: { n: '1', edges: '', source: '0', destination: '0' }, why: 'The smallest case: the only walk stops at once, at the destination: true.' },
    { name: 'Destination has a way out', raw: { n: '3', edges: '0-1, 1-2', source: '0', destination: '1' }, why: 'Walks pass 1 and stop at 2, so not every walk ends at 1: false.' },
    { name: 'A loop source cannot reach', raw: { n: '5', edges: '3-4, 4-3, 1-0, 2-0', source: '1', destination: '0' }, why: 'The graph is disconnected; the loop 3 ↔ 4 is out of reach, so it does not matter: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const dag = rand() < 0.6;
    const p = 0.15 + rand() * 0.35;
    const pairs: Edge[] = [];
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (u !== v && (!dag || u < v) && rand() < p) pairs.push([u, v]);
      }
    }
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as Edge;
      pairs[i] = pairs[j] as Edge;
      pairs[j] = t;
    }
    const edges = pairs.slice(0, MAX_E);
    const source = dag ? randInt(rand, 0, Math.max(0, Math.floor(n / 2))) : randInt(rand, 0, n - 1);
    const sinks = Array.from({ length: n }, (_, i) => i).filter((i) => !edges.some(([a]) => a === i));
    const destination = sinks.length > 0 && rand() < 0.8 ? (sinks[randInt(rand, 0, sinks.length - 1)] as number) : randInt(rand, 0, n - 1);
    return { n: S(n), edges: edgeText(edges), source: S(source), destination: S(destination) };
  },
});
