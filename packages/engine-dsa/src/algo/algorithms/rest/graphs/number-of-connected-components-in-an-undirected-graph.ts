import type { Viz } from '../../../types.js';
import { type GraphIn, graphInput, graphViz, randomGraph, trueAt } from '../../graph/kit.js';
import { N, doocs, leetcode, problem, restCredit, solveNote, tufPage } from '../kit.js';

const io = graphInput({ maxN: 8, maxEdges: 10, directed: false });

const header = solveNote(
  'returns how many separate connected pieces the undirected graph falls into',
  'n (the node count) and edges (the [u, v] pairs)',
  'A plain function; the graph structure is built inside it from the edge list.',
  'Counting isolated friend circles, power-grid islands or unconnected network segments.',
);

const flags = (v: unknown): boolean[] => (Array.isArray(v) ? v.map((x) => x === true) : []);
const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: GraphIn): Viz {
  const u = at(v['u']);
  const w = at(v['v']);
  const edge: [number, number] | null = u !== null && w !== null ? [u, w] : null;
  if (Array.isArray(v['label'])) {
    return graphViz(input.n, input.edges, { dist: list(v['label']), edge, frontierLabel: 'Labels' });
  }
  return graphViz(input.n, input.edges, {
    current: at(v['x']) ?? at(v['s']),
    settled: trueAt(flags(v['seen'])),
    frontier: list(v['stack']),
    frontierLabel: 'Stack',
    edge,
  });
}

export const numberOfConnectedComponentsInAnUndirectedGraph = problem<GraphIn, number>({
  id: 'number-of-connected-components-in-an-undirected-graph',
  title: 'Number of Connected Components in an Undirected Graph',
  source: restCredit(100, 'Number of Connected Components in an Undirected Graph', [
    tufPage('number-of-connected-components-in-an-undirected-graph', 'Number of Connected Components in an Undirected Graph'),
    doocs(323, 'Number of Connected Components in an Undirected Graph'),
    leetcode('number-of-connected-components-in-an-undirected-graph', 323, 'Number of Connected Components in an Undirected Graph'),
  ]),
  family: 'graph',
  catalogueIds: ['t0100'],
  fields: io.fields,
  limits: '1–8 nodes, 0–10 undirected edges, no self-loops or repeated edges. (The original allows up to 2000 nodes and 5000 edges, at least one edge; zero edges is allowed here too.)',
  parse: io.parse,
  oracle({ n, edges }) {
    const root = new Map<number, number>();
    const find = (a: number): number => {
      let r = a;
      while ((root.get(r) ?? r) !== r) r = root.get(r) ?? r;
      return r;
    };
    let groups = n;
    for (const [a, b] of edges) {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) {
        root.set(ra, rb);
        groups -= 1;
      }
    }
    return groups;
  },
  format: (o) => String(o),
  pic,
  brute: {
    name: 'Spread the smallest label until nothing changes',
    idea: 'Give every node its own number as a label. Sweep the edges again and again; whenever the two ends of an edge disagree, both take the smaller label. When a whole sweep changes nothing, each piece carries one label, so count the distinct labels.',
    watch: ['label', 'changed', 'u', 'v'],
    listing: `function solve({ n, edges }) {
  const label = Array.from({ length: n }, (_, i) => i);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [u, v] of edges) {
      if (label[u] !== label[v]) {
        label[u] = Math.min(label[u], label[v]);
        label[v] = label[u];
        changed = true;
      }
    }
  }
  return new Set(label).size;
}`,
    notes: [
      header,
      N(2, 'Gives every node its own label: node i gets label i.', 'At the start, nobody is known to be connected to anyone else.', 'Array.from with (_, i) => i fills 0 to n − 1.', 'Random labels would work, but node numbers make the "smallest wins" rule easy to follow.', 'Label propagation for grouping things.'),
      N(3, 'Sets changed to true so the first sweep runs.', 'The loop below repeats as long as the previous sweep changed something.', 'A boolean flag, set true only to enter the loop once.', 'A do…while loop would avoid the fake start value, but the engine does not trace those.', 'Repeating a relaxation until it settles.'),
      N(4, 'Repeats sweeps while the last one changed a label.', 'A label can only move one edge per sweep, so long chains need several sweeps.', 'Tests the changed flag.', 'A fixed number of n sweeps would also be enough, but often wasteful.', 'Iterating to a fixed point.'),
      N(5, 'Assumes this sweep will change nothing.', 'Any disagreement found below sets it back to true.', 'Resets the flag at the start of the sweep.', 'Counting the changes would show the same with more detail.', 'The "anything changed?" flag of a fixed-point loop.'),
      N(6, 'Takes each edge u-v in typed order.', 'Every edge is a chance for a smaller label to spread.', 'Destructuring names the endpoints u and v.', 'Sweeping in a smarter order (like BFS) would settle in one pass; that is the optimal idea.', 'Relaxing every edge once per round.'),
      N(7, 'Checks whether the two ends carry different labels.', 'Joined nodes are in the same piece, so they must end up with equal labels.', 'Compares label[u] with label[v].', 'Always assigning would do no harm but would hide when work happened.', 'Detecting disagreement between neighbours.'),
      N(8, 'Gives u the smaller of the two labels.', 'Always moving toward the smaller label guarantees the process stops.', 'Math.min picks the smaller number.', 'Taking the larger would also settle; the rule just has to be consistent.', 'Min-label propagation.'),
      N(9, 'Copies that label onto v as well.', 'Now both ends of the edge agree.', 'Assigns label[u] to label[v].', 'Updating only one end would need more sweeps to settle.', 'Spreading a label across an edge.'),
      N(10, 'Notes that this sweep changed something.', 'The loop must run another sweep, because the new label may need to spread further.', 'Sets the flag to true.', 'Without this flag the loop could stop too early or never stop.', 'Marking progress in a fixed-point loop.'),
      N(14, 'Returns how many different labels are left.', 'After settling, each piece shares exactly one label, the smallest node number in it.', 'A Set keeps one copy of each label; size counts them.', 'Counting nodes whose label equals their own number gives the same count.', 'Counting groups after a labelling pass.'),
    ],
    complexity: { time: 'O(n × m)', space: 'O(n)', reason: 'A label moves at least one edge further each sweep, so at most n sweeps of m edges run. Only the label array of n numbers is stored.' },
  },
  optimal: {
    name: 'One depth-first search per unvisited node',
    idea: 'Build neighbour lists, then scan the nodes in order. Each node not yet visited starts a new piece: count it and flood out from it with a stack, marking everything it reaches. Every node and edge is handled a constant number of times.',
    watch: ['adj', 'u', 'v', 'seen', 'count', 's', 'stack', 'x', 'y'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  const seen = new Array(n).fill(false);
  let count = 0;
  let stack = [];
  let x = -1;
  let y = -1;
  let u = -1;
  let v = -1;
  for ([u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  for (let s = 0; s < n; s++) {
    if (seen[s]) {
      continue;
    }
    count++;
    seen[s] = true;
    stack = [s];
    while (stack.length > 0) {
      x = stack.pop();
      for (y of adj[x]) {
        if (!seen[y]) {
          seen[y] = true;
          stack.push(y);
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates one empty neighbour list per node, adj[0] to adj[n − 1].', 'Each node needs its own list of the nodes it touches, filled from the edges below.', 'Array.from with a function makes n separate arrays; fill([]) would share one array.', 'An adjacency matrix costs n² space and n work to list a node\'s neighbours.', 'Turning an edge list into a graph you can walk.'),
      N(3, 'Creates a visited flag for every node, all false.', 'A node already swallowed by some piece must never start or join another.', 'new Array(n).fill(false) makes n false values.', 'A Set of visited nodes works the same way with hashing.', 'The visited marks of any graph search.'),
      N(4, 'Starts the piece counter at 0.', 'Each new search start adds exactly one piece.', 'A plain number that only ever goes up by one.', 'Counting distinct labels afterwards is the brute force\'s way.', 'Counting connected components.'),
      N(5, 'Declares the stack of nodes waiting to be expanded.', 'Depth-first search expands the most recently found node next.', 'A plain array used with push and pop.', 'A queue with shift would make it breadth-first; the count is the same.', 'Iterative depth-first search.'),
      N(6, 'Declares x, the node being expanded.', 'All loop variables are declared up front so the trace can show them at every step.', 'Starts at -1, meaning "none yet".', 'A const inside the loop would be out of view between searches.', 'Keeping a loop variable visible for tracing.'),
      N(7, 'Declares y, the neighbour being looked at.', 'The inner loop below reuses this variable instead of declaring a new one.', 'Starts at -1, meaning "none yet".', 'for (const y of …) is the usual form; it hides y outside the loop.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares u, one end of the edge being read.', 'The edge loop below assigns into u and v directly.', 'Starts at -1, meaning "no edge yet".', 'for (const [u, v] of edges) is the usual form; it hides u outside the loop.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Declares v, the other end of the edge being read.', 'Paired with u for each edge.', 'Starts at -1, meaning "no edge yet".', 'Same choice as for u above.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Walks the edges in typed order, unpacking each into u and v.', 'Every edge must be written into both of its endpoints\' lists.', 'Destructuring assigns the pair\'s two numbers to the existing u and v.', 'Keeping the typed order makes the neighbour order predictable.', 'Loading graph data from an edge list.'),
      N(11, 'Records v as a neighbour of u.', 'From u you can now step to v.', 'push appends, so neighbours stay in edge order.', 'A Set per node would refuse duplicates; the input already has none.', 'Building adjacency lists.'),
      N(12, 'Records u as a neighbour of v as well.', 'The graph is undirected, so the edge can be walked both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Any two-way relation: roads, friendships, cables.'),
      N(14, 'Tries every node s as a possible start of a new piece.', 'A piece whose nodes are all unvisited must be discovered somewhere.', 's runs from 0 to n − 1.', 'Picking only unvisited nodes from a list would skip the check below.', 'The outer loop of component counting.'),
      N(15, 'Checks whether s already belongs to a counted piece.', 'Starting again from a visited node would count the same piece twice.', 'Reads the flag seen[s].', 'Removing visited nodes from a set avoids the check but costs more.', 'Skipping already-grouped items.'),
      N(16, 'Skips to the next node.', 's was reached earlier from a node of its piece.', 'continue jumps to the next pass of the for loop.', 'Wrapping the rest in an if (!seen[s]) block reads the same.', 'Skipping work that is already done.'),
      N(18, 'Counts a new piece.', 's was not reached by any earlier search, so its piece is new.', 'count++ adds one.', 'Recording s as the piece\'s representative would let you list the pieces.', 'Counting connected components.'),
      N(19, 'Marks s as visited.', 'So that no later step pushes it again.', 'Sets seen[s] to true.', 'Marking when popped instead can push a node twice.', 'Seeding a graph search.'),
      N(20, 'Starts the stack with s alone.', 'The flood fill of this piece begins at s.', 'A fresh array holding s.', 'A recursive dfs(s) call does the same using the call stack.', 'Seeding an iterative depth-first search.'),
      N(21, 'Keeps expanding while nodes wait on the stack.', 'An empty stack means the whole piece around s is marked.', 'Checks the stack length.', 'Recursion would end when the calls return instead.', 'The main loop of iterative DFS.'),
      N(22, 'Takes the most recently found node off the stack.', 'Its neighbours are looked at next.', 'pop removes and returns the last entry.', 'shift would take the oldest instead, giving breadth-first order.', 'Popping in depth-first search.'),
      N(23, 'Looks at each neighbour y of x.', 'Every neighbour is in the same piece as x.', 'for…of over adj[x], assigning each entry to y.', 'An adjacency matrix would make each expansion cost n.', 'Expanding a node in any graph search.'),
      N(24, 'Checks whether y is still unvisited.', 'A visited neighbour is already marked and maybe already expanded.', 'Reads seen[y] and negates it.', 'Pushing every neighbour and checking when popped also works, with a larger stack.', 'The visited check of every search.'),
      N(25, 'Marks y as visited.', 'It belongs to the piece being flooded.', 'Sets seen[y] to true.', 'Storing the piece number instead of true would label the pieces.', 'Marking a node in depth-first search.'),
      N(26, 'Pushes y so its neighbours get expanded later.', 'Nodes further away may only be reachable through y.', 'push adds to the end, which pop takes next.', 'A recursive call on y would go deeper at once.', 'Pushing in iterative depth-first search.'),
      N(31, 'Returns the number of pieces counted.', 'Every node is now visited, and each piece was counted once at its first node.', 'count holds the total.', 'Returning the label array would answer "which piece is each node in".', 'The end of a component count.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Building the lists touches each edge twice; the searches visit each node once and scan each list once. The lists hold 2m entries and the flags and stack n.' },
  },
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1 and a list of edges. Nodes that can reach each other along edges form one connected piece. Return how many such pieces there are; a node with no edges is a piece by itself.',
    inputFormat: 'n: the number of nodes (1 to 8 here). edges: pairs like 0-1, 2-3, each joining two different nodes, no pair repeated.',
    outputFormat: 'One whole number from 1 to n: the number of connected pieces in the graph.',
    intuition: 'Walk through the nodes. Whenever you meet a node that no earlier search has touched, you have found a new piece: count it, then flood out from it so that every node of that piece is marked and never counted again.',
    bruteForce: 'Label every node with its own number and keep sweeping the edges, giving both ends the smaller label, until nothing changes; then count distinct labels: O(n × m).',
    optimal: 'Build adjacency lists and start a depth-first (or breadth-first) search from each unvisited node, counting the starts: O(n + m). Union-find, counting successful merges down from n, is the common alternative.',
    edgeCases: ['n = 1 → 1 piece.', 'No edges → n pieces, one per node.', 'A single edge among many nodes → n − 1 pieces.', 'A cycle inside one piece does not add pieces.'],
    mistakes: ['Counting each search step instead of each search start.', 'Forgetting nodes that appear in no edge: they are pieces too.', 'Adding each edge to only one endpoint\'s list, so the search cannot walk back.'],
    hints: ['When you start a search from a node nobody has reached, what have you just found?', 'How do you make sure a piece is never counted twice?', 'Union-find: each successful merge removes how many pieces?'],
    interview: 'Mention both standard ways: DFS/BFS from each unvisited node in O(n + m), and union-find starting at n and subtracting one per merge, which also works when edges arrive one at a time.',
  },
  examples: [
    { name: 'Three pieces, one lonely node', raw: { n: '7', edges: '0-4, 4-6, 2-5, 1-5' }, why: 'Pieces {0,4,6} and {1,2,5} plus node 3 with no edges: 3 pieces. In the brute force, label 1 reaches nodes 2 and 5 only in a second sweep.' },
    { name: 'A single node', raw: { n: '1', edges: '' }, why: 'The smallest case: one node is one piece.' },
    { name: 'One edge among five nodes', raw: { n: '5', edges: '3-1' }, why: 'Only nodes 1 and 3 join, so the answer is 5 − 1 = 4.' },
    { name: 'A ring is one piece', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0' }, why: 'The cycle makes the search meet visited nodes, but there is still only one piece.' },
  ],
  generate(rand) {
    return randomGraph(rand, { maxN: 8, maxEdges: 10 });
  },
});
