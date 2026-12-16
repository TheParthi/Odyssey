import type { Parsed, Viz } from '../../../types.js';
import { type Edge, type GraphIn, adjNotes, edgePairs, edgeText, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const MAX_EDGES = 8;

const header = solveNote(
  'returns, for every starting node, the node that gets marked last when marking spreads from it (smallest label on a tie)',
  'n (the node count, one more than the edges) and edges (the [u, v] pairs)',
  'A plain function is enough; the neighbour lists are built inside it from the edge list.',
  'Spread questions on a network: which machine hears a broadcast last, wherever it starts.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: GraphIn): Viz {
  const dist = list(v['dist']);
  const x = at(v['x']);
  const p = at(v['p']);
  return graphViz(input.n, input.edges, {
    current: x,
    settled: at(v['best']) === null ? [] : [at(v['best']) as number],
    frontier: Array.isArray(v['queue']) ? list(v['queue']) : list(v['order']),
    frontierLabel: Array.isArray(v['queue']) ? 'Queue' : 'Order',
    dist: dist.length === input.n ? dist.map((d) => (d >= 0 ? d : null)) : undefined,
    edge: x !== null && p !== null && x !== p ? [x, p] : null,
  });
}

/** Independent answer: simulate the marking second by second and keep the last wave. */
function oracleLast({ n, edges }: GraphIn): number[] {
  const nb: number[][] = Array.from({ length: n }, () => []);
  for (const [u, w] of edges) {
    nb[u]?.push(w);
    nb[w]?.push(u);
  }
  const out: number[] = [];
  for (let s = 0; s < n; s++) {
    const marked = new Set<number>([s]);
    let last = [s];
    for (;;) {
      const wave = new Set<number>();
      for (const m of marked) for (const y of nb[m] ?? []) if (!marked.has(y)) wave.add(y);
      if (wave.size === 0) break;
      for (const y of wave) marked.add(y);
      last = [...wave];
    }
    out.push(Math.min(...last));
  }
  return out;
}

export const findTheLastMarkedNodesInTree = problem<GraphIn, number[]>({
  id: 'find-the-last-marked-nodes-in-tree',
  title: 'Find the Last Marked Nodes in Tree',
  source: restCredit(831, 'Find the Last Marked Nodes in Tree', [
    tufPage('find-the-last-marked-nodes-in-tree', 'Find the Last Marked Nodes in Tree'),
    doocs(3313, 'Find the Last Marked Nodes in Tree'),
    leetcode('find-the-last-marked-nodes-in-tree', 3313, 'Find the Last Marked Nodes in Tree'),
  ]),
  family: 'graph',
  catalogueIds: ['t0831'],
  fields: [
    { name: 'edges', label: 'Tree edges', hint: `Pairs like 0-1, 1-2, commas or new lines between them. With k edges the nodes are 0 to k. 1 to ${S(MAX_EDGES)} edges.`, multiline: true },
  ],
  limits: `1–${S(MAX_EDGES)} undirected edges forming one tree on nodes 0 to (number of edges), so 2–${S(MAX_EDGES + 1)} nodes. (The original allows up to 10⁵ nodes; this size keeps every search visible.)`,
  parse(raw): Parsed<GraphIn> {
    const text = (raw['edges'] ?? '').trim();
    if (text === '') return err('edges', 'Enter at least one edge, like 0-1: the tree needs two nodes or more.');
    const count = text.split(/[,;\n]+/).filter((p) => p.trim().length > 0).length;
    if (count > MAX_EDGES) return err('edges', `${S(count)} edges is over the limit of ${S(MAX_EDGES)}.`);
    const n = count + 1;
    const e = edgePairs(raw['edges'], 'edges', n, { maxEdges: MAX_EDGES, directed: false });
    if (!e.ok) return e;
    const nb: number[][] = Array.from({ length: n }, () => []);
    for (const [u, w] of e.input) {
      nb[u]?.push(w);
      nb[w]?.push(u);
    }
    const seen = new Set<number>([0]);
    const todo = [0];
    while (todo.length > 0) {
      const x = todo.pop() as number;
      for (const y of nb[x] ?? []) {
        if (!seen.has(y)) {
          seen.add(y);
          todo.push(y);
        }
      }
    }
    if (seen.size !== n) {
      const lost = Array.from({ length: n }, (_, i) => i).find((i) => !seen.has(i)) ?? 0;
      return err('edges', `These edges do not form one tree: node ${S(lost)} cannot be reached from node 0 (so some other pair closes a loop).`);
    }
    return { ok: true, input: { n, edges: e.input } };
  },
  oracle: oracleLast,
  format: (o) => `[${o.join(', ')}]`,
  pic,
  brute: {
    name: 'Spread from every node',
    idea: 'Marking spreads one edge per second, so the last node marked from s is the node farthest from s. Run a breadth-first search from every node and keep the farthest node it meets, taking the smaller label on a tie. n full searches.',
    watch: ['s', 'x', 'y', 'dist', 'queue', 'best', 'answer'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const answer = [];
  let dist = [];
  let queue = [];
  let x = 0;
  let best = 0;
  let s = 0;
  for (s = 0; s < n; s++) {
    dist = new Array(n).fill(-1);
    dist[s] = 0;
    queue = [s];
    best = s;
    while (queue.length > 0) {
      x = queue.shift();
      if (dist[x] > dist[best] || (dist[x] === dist[best] && x < best)) {
        best = x;
      }
      for (const y of adj[x]) {
        if (dist[y] === -1) {
          dist[y] = dist[x] + 1;
          queue.push(y);
        }
      }
    }
    answer.push(best);
  }
  return answer;
}`,
    notes: [
      header,
      ...adjNotes(2),
      N(7, 'Creates the empty answer list.', 'One answer per starting node, in node order.', 'Each search pushes its result in turn.', 'Pre-sizing with new Array(n) works too; push keeps the order obvious.', 'Collecting one result per start in an all-sources problem.'),
      N(8, 'Declares dist, the marking time of each node for the current start.', 'The marking time of a node is its distance from the start.', 'Refilled for every start.', 'A Map would work; an array indexed by node is simpler.', 'Recording distances from a source.'),
      N(9, 'Declares the queue of the search.', 'Breadth-first order is exactly the order marking spreads in.', 'Reset to the start for every search.', 'A depth-first search gives distances in a tree too, but not in wave order.', 'The waiting line of breadth-first search.'),
      N(10, 'Declares x, the node being taken off the queue.', 'Each step can show which node is being marked and expanded.', 'Declared before the loops.', 'A const inside the loop would be hidden from the step display.', 'The current node of a graph search.'),
      N(11, 'Declares best, the latest-marked node found so far.', 'The answer for this start is the farthest node, smallest label first.', 'Reset to the start for every search.', 'Keeping a list of all farthest nodes would allow returning any of them.', 'A running maximum with a tie rule.'),
      N(12, 'Declares s, the starting node.', 'Every node takes a turn as the first one marked.', 'Declared before the loop so the step display can show it.', 'A let inside the for header would work the same.', 'The outer loop of an all-sources search.'),
      N(13, 'Tries every node as the start.', 'Each start has its own last-marked node.', 's runs from 0 to n − 1.', 'This repetition is exactly what the faster method avoids.', 'Repeating a single-source search from every source.'),
      N(14, 'Marks every node as unmarked (-1).', 'Each start needs a clean marking.', 'fill(-1) means "not marked yet".', 'Reusing the old array without clearing would mix two starts.', 'Resetting search state.'),
      N(15, 'Marks the start at time 0.', 'The start is marked before the spreading begins.', 'A single assignment.', 'Nothing else is marked at time 0.', 'Seeding a distance search.'),
      N(16, 'Puts the start in the queue.', 'Marking spreads out from it.', 'A one-element array.', 'Nothing else needs to be queued first.', 'Seeding a breadth-first search.'),
      N(17, 'Starts best at the start itself.', 'In a one-node world the start is also the last; any real node beats it later.', 'A plain assignment.', 'Starting at -1 would need an extra check in the comparison.', 'Seeding a running maximum with a real candidate.'),
      N(18, 'Keeps going while nodes wait in the queue.', 'Every node gets marked sooner or later.', 'The queue empties when the whole tree is marked.', 'Stopping early is impossible: the last node is only known at the end.', 'The main loop of breadth-first search.'),
      N(19, 'Takes the next node off the front of the queue.', 'Nodes come out in the order they were marked.', 'shift removes and returns the first element.', 'An index pointer avoids the shift cost on big inputs.', 'Dequeuing in a breadth-first search.'),
      N(20, 'Checks whether x was marked later than best, or at the same time with a smaller label.', 'The answer is the farthest node, and the rule for ties makes it one definite node.', 'Compares distances first, then labels.', 'Keeping only the last node dequeued would give a tie winner that depends on edge order.', 'Choosing a maximum with a tie-break rule.'),
      N(21, 'Makes x the best so far.', 'It is the latest-marked node seen, by the rule above.', 'A plain assignment.', 'Storing its distance too would save a lookup.', 'Recording a new maximum.'),
      N(23, 'Looks at each neighbour y of x.', 'Unmarked neighbours are marked one second after x.', 'adj[x] in edge order.', 'An adjacency matrix would scan all n nodes.', 'Expanding a node in a graph search.'),
      N(24, 'Checks whether y is still unmarked.', 'A node is marked only once, at its earliest time.', '-1 means "not marked yet".', 'In a tree, skipping the parent works too.', 'Avoiding revisits in a breadth-first search.'),
      N(25, 'Marks y one second after x.', 'Marking moves one edge per second.', 'One more than the time of x.', 'Edges have no weights, so +1 is exact.', 'Unweighted shortest distances.'),
      N(26, 'Queues y for a later visit.', 'Marking must spread on from y.', 'push adds to the back.', 'Adding to the front would break the wave order.', 'Enqueuing in a breadth-first search.'),
      N(30, 'Records the last-marked node for this start.', 'The search is over, so best is final.', 'push keeps answers in start order.', 'Writing answer[s] would do the same.', 'Collecting all-sources results.'),
      N(32, 'Returns one last-marked node per start.', 'Every node has been tried as the start.', 'answer[i] belongs to start i.', 'Returning the times as well would be a different question.', 'The end of an all-sources search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n breadth-first searches, each O(n) on a tree; the lists, distances and queue take O(n) memory.' },
  },
  optimal: {
    name: 'Reroot: best from below, then best from above',
    idea: 'Give every (node t, distance d) pair one score, d·n + (n − 1 − t): farther wins, and at equal distance the smaller label wins. Root the tree; one pass from the leaves up keeps each node\'s two best scores from below, a second pass from the root down adds the best score from outside the subtree. Each node\'s answer is its larger score, decoded.',
    watch: ['x', 'y', 'p', 's', 'side', 'order', 'par', 'down1', 'down2', 'from1', 'up', 'answer'],
    listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const par = new Array(n).fill(-2);
  par[0] = -1;
  const order = [0];
  let i = 0;
  let x = 0;
  for (i = 0; i < order.length; i++) {
    x = order[i];
    for (const y of adj[x]) {
      if (par[y] === -2) {
        par[y] = x;
        order.push(y);
      }
    }
  }
  const down1 = Array.from({ length: n }, (_, k) => n - 1 - k);
  const down2 = new Array(n).fill(-1);
  const from1 = new Array(n).fill(-1);
  let p = 0;
  let s = 0;
  for (i = n - 1; i > 0; i--) {
    x = order[i];
    p = par[x];
    s = down1[x] + n;
    if (s > down1[p]) {
      down2[p] = down1[p];
      down1[p] = s;
      from1[p] = x;
    } else if (s > down2[p]) {
      down2[p] = s;
    }
  }
  const up = new Array(n).fill(-1);
  const answer = new Array(n).fill(0);
  let side = 0;
  for (i = 0; i < n; i++) {
    x = order[i];
    p = par[x];
    if (p >= 0) {
      side = from1[p] === x ? down2[p] : down1[p];
      up[x] = n + Math.max(up[p], side);
    }
    answer[x] = n - 1 - (Math.max(down1[x], up[x]) % n);
  }
  return answer;
}`,
    notes: [
      header,
      ...adjNotes(2),
      N(7, 'Marks every node as not yet reached (-2) in the parent table.', 'Rooting the tree at 0 gives every node one parent and a subtree.', 'fill(-2) is a value no real parent can have.', 'A visited array plus a parent array would do the same in two arrays.', 'Preparing to root a tree given as an edge list.'),
      N(8, 'Makes node 0 the root, with parent -1.', 'Both passes start or stop at the root.', '-1 differs from -2, so the root counts as reached.', 'Any node could be the root; 0 always exists.', 'Choosing a root for an unrooted tree.'),
      N(9, 'Starts the visiting order with the root.', 'The order lists parents before children; read backwards it lists children first.', 'The array doubles as the breadth-first queue.', 'A recursive depth-first search gives a usable order too, but can overflow the call stack on deep trees.', 'Producing a top-down order for tree dynamic programming.'),
      N(10, 'Declares i, the position in the order.', 'All three passes walk the order by position.', 'Declared once, before the loops.', 'A separate counter per loop would also work.', 'A shared loop index.'),
      N(11, 'Declares x, the node being handled.', 'Each step can show which node it is on.', 'Declared before the loops.', 'A const inside each loop would hide it between passes.', 'The current node of a tree pass.'),
      N(12, 'Walks the order while it keeps growing.', 'Each node taken here adds its children to the end.', 'order.length is read again on every pass, so new nodes are reached.', 'A separate queue with shift would do the same with more copying.', 'Breadth-first search with the output list as its queue.'),
      N(13, 'Takes the node at position i.', 'Its unreached neighbours are its children.', 'An array read at position i.', 'shift would destroy the order needed later.', 'Reading the next node of a breadth-first order.'),
      N(14, 'Looks at each neighbour y of x.', 'All of them except x\'s own parent are its children.', 'adj[x] in edge order.', 'Checking y against par[x] would work in a tree as well.', 'Expanding a node.'),
      N(15, 'Checks whether y has no parent yet.', 'The parent of x is a neighbour too and must not become its child.', '-2 means "never reached".', 'Comparing with par[x] works only because this is a tree.', 'Avoiding revisits in a graph search.'),
      N(16, 'Records x as the parent of y.', 'Both passes move scores across parent links.', 'A plain assignment.', 'A children list per node would also work, but parents are enough.', 'Building a rooted tree from an unrooted one.'),
      N(17, 'Appends y to the order.', 'y must be expanded later, after its parent.', 'push adds to the end.', 'This is the queue push of breadth-first search.', 'Enqueuing in a breadth-first search.'),
      N(21, 'Sets each node\'s best score from below to its own score at distance 0.', 'A node is the farthest node from itself when nothing else exists; children may beat it.', 'n − 1 − k: distance 0, and a smaller label gives a larger score.', 'Two arrays (distance, label) with a two-part comparison work too; one number compares in one step.', 'Packing a two-key comparison into one number.'),
      N(22, 'Sets each node\'s second-best score from below to -1 (none).', 'When the best comes from a child, that child needs the next best for its own outside view.', '-1 is below every real score.', 'Keeping the full sorted list of child scores would cost more.', 'Keeping the top two values for rerooting.'),
      N(23, 'Records which child gave the best score, -1 for "the node itself".', 'A child must not reuse a score that came from its own subtree.', 'Starts at -1 because the node\'s own score is the first best.', 'Comparing scores instead of storing the child fails when they are equal.', 'Remembering the source of a maximum.'),
      N(24, 'Declares p, the parent of x.', 'Scores move between a node and its parent in both passes.', 'Declared before the loops.', 'Reading par[x] every time would do the same with more noise.', 'Naming the other end of a tree edge.'),
      N(25, 'Declares s, a score moved one edge up.', 'Each step up adds one to the distance, which is n to the score.', 'Declared before the loop.', 'Inlining it would compute it twice in the comparisons.', 'Naming a candidate before comparing it.'),
      N(26, 'Walks the order backwards, skipping the root.', 'A child\'s score from below must be final before it is offered to its parent.', 'From position n − 1 down to 1; the root has no parent to offer to.', 'Recursion after the children return gives the same post-order.', 'The bottom-up pass of tree dynamic programming.'),
      N(27, 'Takes the node at position i.', 'All of its children come later in the order, so they are already done.', 'An array read at position i.', 'A stack-based post-order would also work.', 'Visiting nodes children-first.'),
      N(28, 'Looks up its parent p.', 'The parent receives x\'s best score.', 'Reads par[x] from the parent table.', 'Nothing simpler names the parent.', 'Moving along a tree edge.'),
      N(29, 'Moves x\'s best score one edge up.', 'From p, every node below x is one edge farther than from x.', 'Adding n adds 1 to the distance part and leaves the label part alone.', 'Adding 1 to a separate distance array is the two-array version.', 'Shifting a packed score by one level.'),
      N(30, 'Checks whether this beats p\'s best score.', 'p keeps its two best scores and which child gave the best.', 'One comparison of packed scores.', 'Ties cannot happen: different nodes always get different scores.', 'Maintaining the top two values.'),
      N(31, 'Moves p\'s old best down to second place.', 'The old best is now the runner-up.', 'A plain copy of the old best.', 'Skipping this would lose the runner-up that x\'s own outside view needs.', 'Shifting the top two values.'),
      N(32, 'Stores the new best for p.', 'It came from below x.', 'A plain assignment.', 'Math.max would lose track of the runner-up.', 'Updating a maximum.'),
      N(33, 'Remembers that x gave p\'s best.', 'When x later looks outside its subtree, it must use p\'s runner-up instead.', 'Stores the child\'s label.', 'Storing a flag per child would take more memory.', 'Remembering the source of a maximum.'),
      N(34, 'Otherwise checks whether it beats p\'s second best.', 'A runner-up is still needed for the child that gave the best.', 'One comparison of packed scores.', 'A sorted pair would do the same in more lines.', 'Maintaining the top two values.'),
      N(35, 'Stores it as p\'s second best.', 'It is the best score from below that does not come through the best child.', 'A plain assignment.', 'Keeping more than two is never needed.', 'Updating a runner-up.'),
      N(38, 'Creates up, each node\'s best score from outside its subtree (-1 for none).', 'The farthest node may lie above, through the parent.', 'Filled by the top-down pass.', 'Searching outside each subtree again would be the n² brute force.', 'The rerooting half of tree dynamic programming.'),
      N(39, 'Creates the answer array.', 'One last-marked node per start.', 'Indexed by node, filled in the last pass.', 'push would put answers in visiting order, not node order.', 'Collecting per-node results.'),
      N(40, 'Declares side, p\'s best score not coming from x.', 'x may use anything around p except its own subtree.', 'Declared before the loop.', 'Inlining it would make one very long line.', 'Naming a candidate before using it.'),
      N(41, 'Walks the order from the root down.', 'A node\'s outside score needs its parent\'s outside score first.', 'Positions 0 to n − 1.', 'Recursion from the root gives the same pre-order.', 'The top-down pass of rerooting.'),
      N(42, 'Takes the node at position i.', 'Its parent came earlier, so the parent\'s up value is ready.', 'An array read at position i.', 'A stack-based pre-order would also work.', 'Visiting nodes parents-first.'),
      N(43, 'Looks up its parent p.', 'The outside view of x passes through p.', 'Reads par[x] from the parent table.', 'Nothing simpler names the parent.', 'Moving along a tree edge.'),
      N(44, 'Checks that x has a parent.', 'The root has nothing outside its subtree.', 'The root\'s parent is -1.', 'Handling the root before the loop would duplicate the answer line.', 'Special-casing the root in rerooting.'),
      N(45, 'Picks p\'s best score from below that does not come through x.', 'Scores inside x\'s own subtree are not "outside" for x.', 'If x gave p\'s best, use the runner-up; otherwise the best.', 'Without the runner-up, every child of p would need a fresh scan of its siblings.', 'The top-two trick of rerooting.'),
      N(46, 'Sets x\'s outside score: the better of p\'s outside and p\'s other side, one edge farther.', 'Every node outside x\'s subtree is reached from x through p.', 'Adding n adds one edge to the distance part.', 'Math.max with -1 safely ignores a missing side.', 'Combining parent information during rerooting.'),
      N(48, 'Decodes the larger of x\'s two scores into a node label.', 'The best overall is the best from below or the best from outside.', 'score mod n is n − 1 − label, so the label is n − 1 minus it.', 'Storing labels separately avoids the decoding but doubles the bookkeeping.', 'Unpacking a packed score.'),
      N(50, 'Returns one last-marked node per start.', 'Every node has both of its scores.', 'answer[i] belongs to start i.', 'Returning the times as well is a different question.', 'The end of a rerooting computation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes over the n nodes (rooting, bottom-up, top-down), each doing O(1) work per node and edge; the arrays take O(n) memory.' },
  },
  teaching: {
    statement: 'A tree has n nodes numbered 0 to n − 1. Pick one node and mark it at second 0. Every second after that, each unmarked node next to a marked node becomes marked. For every possible starting node, report the node that is marked last. When several nodes are marked in that final second, report the smallest label (the original accepts any one of them; this version fixes one so the answer is a single list).',
    inputFormat: 'edges: the tree as pairs like 0-1, 1-2, commas or new lines between them. With k edges the nodes are 0 to k.',
    outputFormat: 'A list of n node numbers: entry i is the node marked last when marking starts at node i.',
    intuition: 'Marking moves one edge per second, so a node is marked at a time equal to its distance from the start. The last one marked is the farthest node. Packing "distance, then smaller label" into one score, d·n + (n − 1 − label), turns the question into "largest score reachable from each node", which rerooting answers for every node at once.',
    bruteForce: 'Breadth-first search from every node, keeping the farthest node (smallest label on a tie): n searches of O(n) each, O(n²) in all.',
    optimal: 'Root the tree. Bottom-up, each node keeps its best and second-best score from its own subtree and which child gave the best. Top-down, each node gets the best score from outside its subtree via its parent, using the parent\'s runner-up when the best came through the node itself. O(n) time and memory.',
    edgeCases: ['Two nodes: each start\'s last-marked node is the other one.', 'A star: from the centre every leaf is marked at second 1, so the smallest leaf label is reported.', 'A path: the last-marked node is always one of the two ends, the farther one.', 'The tree is always connected, so every node does get marked.'],
    mistakes: ['Returning the time of the last marking instead of the node.', 'In rerooting, letting a child reuse its parent\'s best score when that best came from the child\'s own subtree.', 'Leaving ties to the order the search happens to visit nodes in, which makes the answer depend on edge order.'],
    hints: ['When is a node marked, in terms of the start? So which node is marked last?', 'For a node x, the farthest node is either inside x\'s subtree or reached through x\'s parent. What does the parent need to remember so every child can ask it?'],
    interview: 'Restate it as "farthest node from every node". The well-known fast answer for "any farthest node" uses the diameter: the farther of its two ends works. With a fixed tie rule, rerooting with top-two values does it in O(n); say which version the interviewer wants.',
  },
  examples: [
    { name: 'Second-best child matters', raw: { edges: '0-1, 0-2, 2-3' }, why: 'Node 0\'s best score comes through 2, so node 2 must use the runner-up (through 1) when it looks outside its subtree.' },
    { name: 'Star with ties', raw: { edges: '0-3, 0-1, 0-2' }, why: 'From the centre all leaves are marked together, so the smallest label wins; from a leaf, two other leaves tie.' },
    { name: 'Two nodes', raw: { edges: '1-0' }, why: 'The smallest tree: each node is the other\'s answer.' },
    { name: 'Long branch', raw: { edges: '4-2, 2-0, 0-1, 1-3, 1-5' }, why: 'A path 4–2–0–1 with two leaves at the end: the far end flips between 4 and 3 depending on the start.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, rand() < 0.25 ? MAX_EDGES + 1 : 4);
    const label = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = label[i] as number;
      label[i] = label[j] as number;
      label[j] = t;
    }
    const edges: Edge[] = [];
    for (let i = 1; i < n; i++) {
      const p = randInt(rand, rand() < 0.5 ? 0 : Math.max(0, i - 2), i - 1);
      edges.push(rand() < 0.5 ? [label[i] as number, label[p] as number] : [label[p] as number, label[i] as number]);
    }
    return { edges: edgeText(edges) };
  },
});
