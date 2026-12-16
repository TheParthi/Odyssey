import type { Parsed, Viz } from '../../../types.js';
import { graphViz } from '../../graph/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Pair = [number, number];

interface In {
  readonly edges: Pair[];
}

const TITLE = 'Redundant Connection';

const header = solveNote(
  'returns the edge that can be removed so the remaining graph is a tree; when several can, the one listed last',
  'edges',
  'A plain function is enough; the graph is built inside it from the edge list.',
  'Finding the one extra cable or link that closes a loop in a network that should be a tree.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function parseEdges(raw: string | undefined): Parsed<In> {
  const field = 'edges';
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return { ok: false, errors: [{ field, message: 'Enter the edges, one "a b" pair per line.' }] };
  if (lines.length < 3) return { ok: false, errors: [{ field, message: `${S(lines.length)} edges is too few: a tree plus one extra edge needs at least 3.` }] };
  if (lines.length > 7) return { ok: false, errors: [{ field, message: `${S(lines.length)} edges is over the limit of 7.` }] };
  const n = lines.length;
  const edges: Pair[] = [];
  const seen = new Set<string>();
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/);
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)} ("${line}") should be two whole numbers, "a b".` }] };
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (a < 1 || a > n || b < 1 || b > n) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: with ${S(n)} edges the nodes are numbered 1 to ${S(n)}.` }] };
    if (a === b) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: an edge must join two different nodes.` }] };
    const key = `${S(Math.min(a, b))}-${S(Math.max(a, b))}`;
    if (seen.has(key)) return { ok: false, errors: [{ field, message: `Line ${S(i + 1)}: the edge ${key} is listed twice.` }] };
    seen.add(key);
    edges.push([a, b]);
  }
  const adj: number[][] = Array.from({ length: n + 1 }, (): number[] => []);
  for (const [a, b] of edges) {
    adj[a]?.push(b);
    adj[b]?.push(a);
  }
  const reached = new Set<number>([1]);
  const todo: number[] = [1];
  while (todo.length > 0) {
    const x = todo.pop() ?? 1;
    for (const y of adj[x] ?? []) {
      if (!reached.has(y)) {
        reached.add(y);
        todo.push(y);
      }
    }
  }
  if (reached.size !== n) return { ok: false, errors: [{ field, message: `The graph must be connected: nodes 1 to ${S(n)} must all be joined, as a tree plus one extra edge.` }] };
  return { ok: true, input: { edges } };
}

function dsuPic(v: Vars): Viz {
  const parent = nums(v['parent']);
  const size = nums(v['size']);
  const u = at(v['u']);
  const w = at(v['v']);
  const hl = [at(v['a']), at(v['b']), at(v['x'])].filter((x): x is number => x !== null && x > 0);
  const answer = nums(v['answer']);
  return {
    kind: 'dsu',
    parent,
    size: size.length === parent.length ? size : parent.map(() => 1),
    highlight: hl,
    edge: u !== null && w !== null ? ([u, w] as const) : null,
    components: Math.max(0, parent.filter((p, i) => i > 0 && p === i).length),
    answers: ['slot 0 is unused: nodes are 1 to n', ...(answer.length === 2 ? [`extra edge: ${S(answer[0])}-${S(answer[1])}`] : [])],
  };
}

export const redundantConnection = problem<In, number[]>({
  id: 'redundant-connection',
  title: TITLE,
  source: xCredit('x063', TITLE, [
    page(`TakeUForward article: "${TITLE}"`, 'https://takeuforward.org/blogs/data-structure-and-algorithm/redundant-connection'),
    doocs(684, TITLE),
    leetcode('redundant-connection', 684, TITLE),
  ]),
  family: 'dsu',
  catalogueIds: ['x063'],
  fields: [{ name: 'edges', label: 'Edges', hint: 'One edge per line as "a b". With n edges the nodes are 1 to n; 3 to 7 edges, no repeats, no self-loops, and the graph must be connected (a tree plus one extra edge).', multiline: true }],
  limits: '3–7 edges on nodes 1..n (n = number of edges), connected, no repeated edges or self-loops. (The original allows up to 1000 edges; seven keeps every search and union visible.)',
  parse: (raw) => parseEdges(raw['edges']),
  oracle({ edges }) {
    const n = edges.length;
    for (let skip = n - 1; skip >= 0; skip--) {
      const adj: number[][] = Array.from({ length: n + 1 }, (): number[] => []);
      edges.forEach(([a, b], i) => {
        if (i !== skip) {
          adj[a]?.push(b);
          adj[b]?.push(a);
        }
      });
      const reached: boolean[] = Array.from({ length: n + 1 }, (): boolean => false);
      reached[1] = true;
      const queue: number[] = [1];
      let count = 1;
      for (let h = 0; h < queue.length; h++) {
        for (const y of adj[queue[h] ?? 1] ?? []) {
          if (!reached[y]) {
            reached[y] = true;
            count++;
            queue.push(y);
          }
        }
      }
      if (count === n) return [...(edges[skip] ?? [])];
    }
    return [];
  },
  format: (o) => (o.length === 2 ? `[${S(o[0])}, ${S(o[1])}]` : '[]'),
  pic(v, input) {
    const n = input.edges.length;
    const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<unknown>)].filter((x): x is number => typeof x === 'number') : [];
    const u = at(v['u']);
    const w = at(v['v']);
    return graphViz(n + 1, input.edges, {
      current: at(v['x']),
      settled: seen,
      frontier: nums(v['stack']),
      frontierLabel: 'Stack (node 0 is unused)',
      edge: u !== null && w !== null ? [u, w] : null,
    });
  },
  brute: {
    name: 'Search before adding each edge',
    idea: 'Add the edges one by one. Before adding u-v, search the graph built so far from u: if v is already reachable, this edge closes the cycle, and it is the last cycle edge in the list. Each search can cost O(n), so the whole thing is O(n²).',
    watch: ['adj', 'answer', 'u', 'v', 'seen', 'stack', 'x', 'y'],
    listing: `function solve({ edges }) {
  const adj = Array.from({ length: edges.length + 1 }, () => []);
  let answer = [];
  for (const [u, v] of edges) {
    const seen = new Set([u]);
    const stack = [u];
    while (stack.length > 0) {
      const x = stack.pop();
      for (const y of adj[x]) {
        if (!seen.has(y)) {
          seen.add(y);
          stack.push(y);
        }
      }
    }
    if (seen.has(v)) {
      answer = [u, v];
      break;
    }
    adj[u].push(v);
    adj[v].push(u);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'The graph is built edge by edge, so it starts with no edges.', 'Array.from makes edges.length + 1 lists; slot 0 is unused because nodes start at 1.', 'Subtracting 1 from every node saves a slot but adds noise to every line.', 'Building an adjacency list incrementally.'),
      N(3, 'Starts the answer as an empty pair.', 'It is filled in when the cycle-closing edge is found.', 'An empty array means "not found yet".', 'null works too but would need a different return type.', 'A result holder filled inside a loop.'),
      N(4, 'Visits the edges in the order given.', 'The first edge that closes a cycle is the last cycle edge in the list, which is the one asked for.', 'for-of with destructuring hands each pair to u and v.', 'Walking the list backwards would need a different test per edge.', 'Processing edges one at a time.'),
      N(5, 'Starts a seen set holding u.', 'The search must not visit a node twice.', 'new Set([u]) marks the start as seen.', 'A boolean array of size n + 1 does the same.', 'Visited marks for a graph search.'),
      N(6, 'Starts a stack holding u.', 'The search explores from u through the edges added so far.', 'An array used with push and pop.', 'A queue (BFS) would answer the same reachability question.', 'Depth-first search with an explicit stack.'),
      N(7, 'Keeps searching while nodes wait on the stack.', 'An empty stack means every node reachable from u has been found.', 'Checks the stack length.', 'A recursive DFS does the same with the call stack.', 'The main loop of an iterative DFS.'),
      N(8, 'Takes the top node x off the stack.', 'Its neighbours are explored next.', 'pop removes the last element.', 'shift would make it a BFS; both work here.', 'Popping in an iterative DFS.'),
      N(9, 'Looks at each neighbour y of x.', 'Any of them may be a node not reached yet.', 'for-of over adj[x], the edges added so far.', 'An index loop does the same.', 'Expanding a node in a graph search.'),
      N(10, 'Checks that y has not been seen.', 'Seen nodes are already on the stack or done.', 'Set.has is O(1).', 'Skipping the check loops forever on a cycle-free graph with two-way edges.', 'Visited checks in a graph search.'),
      N(11, 'Marks y as seen.', 'It must not be pushed again.', 'Set.add stores it.', 'Marking when popped instead lets a node be pushed twice.', 'Marking nodes when they are discovered.'),
      N(12, 'Pushes y to be explored.', 'Its neighbours may lead further.', 'push adds it to the top of the stack.', 'A recursive call would do the same.', 'Growing the DFS frontier.'),
      N(16, 'Checks whether v is already reachable from u.', 'If it is, the edges added so far already join u and v, so u-v would close a cycle.', 'Set.has on the search result.', 'Stopping the search as soon as v is seen saves work but adds a check inside the loop.', 'Cycle detection before adding an edge.'),
      N(17, 'Records u-v as the answer.', 'It is the first edge that closes a cycle, so it is the last cycle edge in the list.', 'Stores the pair as given.', 'Sorting the pair would change the edge the problem asks to return.', 'Recording a result found in a loop.'),
      N(18, 'Stops processing edges.', 'With exactly one extra edge there is nothing else to find.', 'break leaves the for loop.', 'Returning directly works too; one return keeps the exit in one place.', 'Leaving a loop early.'),
      N(20, 'Adds v to u\'s neighbours.', 'The edge did not close a cycle, so it becomes part of the graph.', 'push onto adj[u].', 'Adding before the search would make v trivially reachable.', 'Building an undirected graph.'),
      N(21, 'Adds u to v\'s neighbours.', 'Edges are undirected, so both ends must know each other.', 'push onto adj[v].', 'Forgetting this makes searches miss paths.', 'Building an undirected graph.'),
      N(23, 'Returns the cycle-closing edge.', 'The loop stopped at it.', 'answer holds [u, v].', 'Every valid input has one, so the empty pair is never returned.', 'Returning a result found in a loop.'),
    ],
    complexity: { time: 'O(N×N)', space: 'O(N)', reason: 'Each of the N edges triggers a search over at most N nodes and N edges added so far; the adjacency lists, seen set and stack hold O(N) entries.' },
  },
  optimal: {
    name: 'Union-Find: the first edge joining two nodes already together',
    idea: 'Keep groups of connected nodes in a disjoint-set structure. For each edge, find both ends\' group leaders. Different leaders: join the groups. The same leader: u and v were already connected, so this edge closes the cycle. Path halving and union by size make each find almost O(1).',
    watch: ['parent', 'size', 'answer', 'u', 'v', 'a', 'b', 'x'],
    pic: dsuPic,
    listing: `function solve({ edges }) {
  const parent = Array.from({ length: edges.length + 1 }, (_, i) => i);
  const size = parent.map(() => 1);
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  let answer = [];
  for (const [u, v] of edges) {
    const a = find(u);
    const b = find(v);
    if (a === b) {
      answer = [u, v];
      break;
    }
    if (size[a] < size[b]) {
      parent[a] = b;
      size[b] += size[a];
    } else {
      parent[b] = a;
      size[a] += size[b];
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Makes every node its own group leader.', 'Before any edge, each node is alone.', 'parent[i] = i for 0..n; slot 0 is unused because nodes start at 1.', 'A map from node to leader works too but an array is simpler.', 'Initialising a disjoint-set structure.'),
      N(3, 'Gives every group size 1.', 'Union by size hangs the smaller group under the larger one.', 'map turns each slot into 1.', 'Union by rank works equally well.', 'Keeping DSU trees shallow.'),
      N(4, 'Declares find(x), which returns the leader of x\'s group.', 'Two nodes are connected exactly when they share a leader.', 'It climbs parent links up to a node that is its own parent.', 'A recursive find with full path compression works too.', 'The core query of Union-Find.'),
      N(5, 'Climbs while x is not a leader.', 'Only a leader points to itself.', 'Compares parent[x] with x.', 'Recursing until the root is the same idea.', 'Walking up a DSU tree.'),
      N(6, 'Points x at its grandparent (path halving).', 'Shortening the path makes later finds faster.', 'parent[x] becomes parent[parent[x]].', 'Full path compression points every node at the root, with a second pass.', 'Path compression in Union-Find.'),
      N(7, 'Moves x one step up.', 'It continues the climb from the (new) parent.', 'x takes parent[x].', 'Nothing simpler continues the walk.', 'Walking up a DSU tree.'),
      N(9, 'Returns the leader.', 'x now points to itself, so it is the root of its group.', 'Returns x, the node that is its own parent.', 'Returning the depth too would allow union by rank.', 'Finishing a DSU find.'),
      N(11, 'Starts the answer as an empty pair.', 'It is filled when the cycle-closing edge appears.', 'An empty array means "not found yet".', 'null would need a different return type.', 'A result holder filled inside a loop.'),
      N(12, 'Visits the edges in the order given.', 'The first edge whose ends are already joined is the last cycle edge in the list.', 'for-of with destructuring gives u and v.', 'Processing backwards needs a different test.', 'Processing edges one at a time.'),
      N(13, 'Finds u\'s leader, a.', 'Needed to tell whether u and v are already connected.', 'Calls find(u), which also halves its path.', 'Caching leaders is unsafe because unions change them.', 'Querying a DSU for one end of an edge.'),
      N(14, 'Finds v\'s leader, b.', 'Compared with a to test connection.', 'Calls find(v), which also halves its path.', 'Same as the line above, for the other end.', 'Querying a DSU for the other end of an edge.'),
      N(15, 'Checks whether u and v already share a leader.', 'If they do, a path already joins them, so this edge closes a cycle.', 'Compares the two leaders.', 'Comparing u with v directly says nothing about connection.', 'Cycle detection with Union-Find.'),
      N(16, 'Records u-v as the answer.', 'It is the edge whose removal leaves a tree, the last such in the list.', 'Stores the pair as given.', 'Sorting the pair would change the edge returned.', 'Recording a result found in a loop.'),
      N(17, 'Stops processing edges.', 'There is exactly one extra edge.', 'break leaves the for loop.', 'Returning directly does the same.', 'Leaving a loop early.'),
      N(19, 'Checks whether a\'s group is smaller than b\'s.', 'The smaller group goes under the larger one to keep trees shallow.', 'Compares the two sizes.', 'Always hanging a under b works but can build long chains.', 'Union by size in a disjoint-set structure.'),
      N(20, 'Hangs a\'s group under b.', 'a\'s group is the smaller one.', 'parent[a] becomes b.', 'Hanging b under a would make the tree taller.', 'Joining two DSU groups.'),
      N(21, 'Adds a\'s size to b\'s.', 'b now leads both groups.', 'size[b] grows by size[a].', 'Forgetting this breaks later size comparisons.', 'Keeping DSU sizes current.'),
      N(23, 'Hangs b\'s group under a.', 'b\'s group is not larger, so a leads.', 'parent[b] becomes a.', 'Hanging a under b would make the tree taller.', 'Joining two DSU groups.'),
      N(24, 'Adds b\'s size to a\'s.', 'a now leads both groups.', 'size[a] grows by size[b].', 'Forgetting this breaks later size comparisons.', 'Keeping DSU sizes current.'),
      N(27, 'Returns the cycle-closing edge.', 'The loop stopped at it.', 'answer holds [u, v].', 'Every valid input has one, so the empty pair is never returned.', 'Returning a result found in a loop.'),
    ],
    complexity: { time: 'O(N×α(N))', space: 'O(N)', reason: 'Each edge costs two finds and at most one union; with union by size and path halving each costs inverse-Ackermann time α(N), which is at most 4 in practice. parent and size hold N + 1 entries.' },
  },
  teaching: {
    statement: 'A graph started as a tree on nodes 1 to n, and then one extra edge between two different nodes was added, giving n edges in all. You get the edge list. Return an edge you can remove so the remaining graph is a tree on all n nodes. If several edges would work, return the one that appears last in the list.',
    inputFormat: 'edges: n pairs "a b", one per line; the nodes are 1 to n.',
    outputFormat: 'The edge to remove, as [a, b] exactly as it appears in the list.',
    intuition: 'The extra edge creates exactly one cycle, and removing any cycle edge leaves a tree. Add the edges in order: the first one whose ends are already connected is the cycle edge that comes last in the list, so it is the answer.',
    bruteForce: 'Before adding each edge, search (DFS) the graph built so far to see whether its ends are already connected: O(N²).',
    optimal: 'Union-Find with path halving and union by size; the first edge whose ends share a leader is the answer: O(N·α(N)).',
    edgeCases: ['A triangle (3 edges) → every edge is on the cycle; the last one is returned.', 'The cycle is not at the end of the list → later tree edges are never examined.', 'The cycle covers every node → the last edge of the whole list is returned.', 'The original asks for a connected graph, so an input that is not connected is refused.'],
    mistakes: ['Returning the first cycle edge in the list instead of the last.', 'Adding the edge to the graph before checking connectivity, so it always looks connected.', 'Forgetting edges are undirected and adding only one direction.', 'Off-by-one: nodes run 1 to n, so arrays need n + 1 slots.'],
    hints: ['How many cycles can one extra edge create in a tree?', 'If you add edges in order, which cycle edge is the first to find its ends already joined?', 'Which structure answers "are these two already connected?" quickly while edges keep arriving?'],
    interview: 'Say why the first edge that joins two already-connected nodes is the last cycle edge. Start with DFS per edge, then Union-Find; mention path compression and union by size. A follow-up is the directed version (LeetCode 685), which needs extra cases for a node with two parents.',
  },
  examples: [
    { name: 'Cycle in the middle of the list', raw: { edges: '1 2\n4 2\n1 4\n3 4\n4 5' }, why: 'The cycle 1-2-4 closes on the third edge; the edges after it are never needed.' },
    { name: 'Two merged pairs', raw: { edges: '1 2\n3 4\n1 3\n2 4' }, why: 'Joining two groups of two makes a node two levels deep, so find has to climb and halve the path.' },
    { name: 'Triangle', raw: { edges: '1 2\n2 3\n1 3' }, why: 'The smallest input: every edge is on the cycle, and the last one is returned.' },
    { name: 'Cycle through every node', raw: { edges: '2 3\n1 5\n3 4\n4 5\n1 2' }, why: 'All five edges form one ring, so the last edge of the list is the answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 7);
    const label: number[] = Array.from({ length: n }, (_, i): number => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      [label[i], label[j]] = [label[j] ?? 1, label[i] ?? 1];
    }
    const edges: Pair[] = [];
    const has = new Set<string>();
    const add = (a: number, b: number): void => {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      edges.push([lo, hi]);
      has.add(`${S(lo)}-${S(hi)}`);
    };
    for (let i = 1; i < n; i++) add(label[i] ?? 1, label[randInt(rand, 0, i - 1)] ?? 1);
    const free: Pair[] = [];
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) if (!has.has(`${S(a)}-${S(b)}`)) free.push([a, b]);
    const extra = free[randInt(rand, 0, free.length - 1)] ?? [1, 2];
    add(extra[0], extra[1]);
    for (let i = edges.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const tmp = edges[i] ?? [1, 2];
      edges[i] = edges[j] ?? [1, 2];
      edges[j] = tmp;
    }
    return { edges: edges.map(([a, b]) => `${S(a)} ${S(b)}`).join('\n') };
  },
});
