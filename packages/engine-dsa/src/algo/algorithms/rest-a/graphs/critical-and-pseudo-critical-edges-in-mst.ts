import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly edges: number[][];
}

type Out = number[][];

const MAX_N = 6;
const MAX_E = 8;
const MAX_W = 9;

const header = solveNote(
  'returns two sorted lists of edge positions: the edges in every minimum spanning tree, then the edges in some but not all of them',
  'n (nodes 0 to n - 1) and edges (each [u, v, w]: an undirected edge of weight w)',
  'A plain function with a helper inside it; nothing here needs a class.',
  'Finding which network links are irreplaceable in every cheapest design, and which have equally cheap alternatives.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const list = (x: unknown): string => (Array.isArray(x) ? `[${x.map(S).join(', ')}]` : '[]');

/** The weighted graph with the edge under examination and the lists so far. */
function graphPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = num(v['i']) ?? num(v['e']);
  const edge = i !== null && i >= 0 && i < input.edges.length ? input.edges[i] : undefined;
  const root = Array.isArray(v['root']) ? (v['root'] as unknown[]) : [];
  const merged = root.flatMap((r, k) => (typeof r === 'number' && r !== k ? [k] : []));
  return {
    kind: 'graph',
    n: input.n,
    edges: input.edges.map(([a, b, w]) => ({ u: a ?? 0, v: b ?? 0, w: w ?? 0 })),
    directed: false,
    current: num(v['x']) ?? num(v['a']),
    settled: merged,
    frontier: [`critical ${list(v['critical'])}`, `pseudo ${list(v['pseudo'])}`],
    frontierLabel: 'edge positions found so far',
    dist: Array.from({ length: input.n }, (): number | null => null),
    edge: edge === undefined ? null : [edge[0] ?? 0, edge[1] ?? 0],
    treeEdges: [],
  };
}

export const criticalAndPseudoCriticalEdgesInMst = problem<In, Out>({
  id: 'critical-and-pseudo-critical-edges-in-mst',
  title: 'Critical and Pseudo-Critical Edges in MST',
  source: restCredit(1278, 'Critical and Pseudo-Critical Edges in MST', [tufPage('critical-and-pseudo-critical-edges-in-mst', 'Critical and Pseudo-Critical Edges in MST')]),
  family: 'graph',
  catalogueIds: ['t1278'],
  fields: [
    { name: 'n', label: 'Nodes n', hint: `A whole number from 2 to ${S(MAX_N)}. Nodes are numbered 0 to n - 1.` },
    { name: 'edges', label: 'Edges', hint: `1 to ${S(MAX_E)} lines "u v w": an undirected edge of weight 1 to ${S(MAX_W)}. No edge from a node to itself, no pair twice, and the graph must be connected. Edge positions count from 0 in the order given.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} nodes, 1–${S(MAX_E)} edges with weights 1–${S(MAX_W)}, connected, no repeated pairs. (The original allows 100 nodes, 200 edges and weights up to 1,000; small weights make ties, which is where pseudo-critical edges come from.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: true, maxEdges: MAX_E, maxW: MAX_W });
    if (!e.ok) return e;
    if (e.input.length === 0) return err('edges', 'Enter at least one edge "u v w".');
    const pairs = new Set<string>();
    const root = Array.from({ length: n.input }, (_, x) => x);
    const find = (x: number): number => {
      let r = x;
      while (root[r] !== r) r = root[r] ?? r;
      return r;
    };
    let parts = n.input;
    for (const [i, { u, v, w }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(i + 1)}: an edge must join two different nodes.`);
      if (w < 1) return err('edges', `Line ${S(i + 1)}: weights run from 1 to ${S(MAX_W)}.`);
      const key = `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
      if (pairs.has(key)) return err('edges', `Line ${S(i + 1)}: the pair ${S(u)}–${S(v)} already has an edge.`);
      pairs.add(key);
      const ru = find(u);
      const rv = find(v);
      if (ru !== rv) {
        root[ru] = rv;
        parts--;
      }
    }
    if (parts !== 1) return err('edges', 'The graph must be connected: some node cannot be reached from node 0.');
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v, w }) => [u, v, w]) } };
  },
  oracle({ n, edges }) {
    const m = edges.length;
    let best = Infinity;
    const trees: number[][] = [];
    for (let mask = 0; mask < 1 << m; mask++) {
      const chosen: number[] = [];
      for (let i = 0; i < m; i++) if ((mask >> i) & 1) chosen.push(i);
      if (chosen.length !== n - 1) continue;
      const label: number[] = Array.from({ length: n }, (_, x): number => x);
      let cycle = false;
      let total = 0;
      for (const i of chosen) {
        const [u, v, w] = edges[i] ?? [0, 0, 0];
        const lu = label[u ?? 0] ?? 0;
        const lv = label[v ?? 0] ?? 0;
        if (lu === lv) {
          cycle = true;
          break;
        }
        for (let x = 0; x < n; x++) if (label[x] === lu) label[x] = lv;
        total += w ?? 0;
      }
      if (cycle) continue;
      if (total < best) {
        best = total;
        trees.length = 0;
      }
      if (total === best) trees.push(chosen);
    }
    const critical: number[] = [];
    const pseudo: number[] = [];
    for (let i = 0; i < m; i++) {
      const hits = trees.filter((t) => t.includes(i)).length;
      if (hits === trees.length) critical.push(i);
      else if (hits > 0) pseudo.push(i);
    }
    return [critical, pseudo];
  },
  format: (o) => `critical [${(o[0] ?? []).join(', ')}], pseudo-critical [${(o[1] ?? []).join(', ')}]`,
  pic: graphPic,
  brute: {
    name: 'Kruskal without each edge, then with it forced in',
    idea: 'First find the MST weight with Kruskal. Then for every edge: run Kruskal again without it; if the weight rises (or the graph falls apart) the edge is in every MST, so it is critical. Otherwise run Kruskal with the edge taken first; if the weight is still the minimum, some MST uses it, so it is pseudo-critical. 2E + 1 runs of Kruskal: O(E²·α).',
    watch: ['order', 'base', 'critical', 'pseudo', 'e', 'without', 'forced', 'skip', 'force', 'root', 'weight', 'parts', 'k', 'i', 'a', 'b'],
    listing: `function solve({ n, edges }) {
  const order = edges.map((_, i) => i).sort((p, q) => edges[p][2] - edges[q][2]);
  const base = kruskal(-1, -1);
  const critical = [];
  const pseudo = [];
  for (let e = 0; e < edges.length; e++) {
    const without = kruskal(e, -1);
    if (without > base) {
      critical.push(e);
      continue;
    }
    const forced = kruskal(-1, e);
    if (forced === base) pseudo.push(e);
  }
  return [critical, pseudo];
  function kruskal(skip, force) {
    const root = Array.from({ length: n }, (_, i) => i);
    let weight = 0;
    let parts = n;
    for (let k = -1; k < order.length; k++) {
      const i = k < 0 ? force : order[k];
      if (i < 0 || i === skip) continue;
      let a = edges[i][0];
      while (root[a] !== a) {
        a = root[a];
      }
      let b = edges[i][1];
      while (root[b] !== b) {
        b = root[b];
      }
      if (a === b) continue;
      root[a] = b;
      weight += edges[i][2];
      parts--;
      if (parts === 1) break;
    }
    return parts === 1 ? weight : Infinity;
  }
}`,
    notes: [
      header,
      N(2, 'Lists the edge positions sorted by weight, lightest first.', 'Kruskal must try edges from cheapest to dearest; positions are kept so the answer can name them.', 'map gives 0..E - 1, sort compares the weights edges[p][2].', 'Sorting the edges themselves would lose their original positions.', 'Preparing Kruskal\'s edge order once for many runs.'),
      N(3, 'Computes base, the weight of a minimum spanning tree.', 'Every later run is compared with this weight.', 'kruskal(-1, -1): skip nothing, force nothing.', 'Prim\'s algorithm gives the same weight.', 'Getting the reference optimum.'),
      N(4, 'Starts the list of critical edges.', 'Edges whose removal makes every spanning tree dearer go here.', 'An empty array; positions are pushed in increasing order.', 'A boolean per edge would need a second pass to list them.', 'Collecting a classification.'),
      N(5, 'Starts the list of pseudo-critical edges.', 'Edges that some, but not every, MST uses go here.', 'An empty array; positions are pushed in increasing order.', 'A single label array per edge would also work.', 'Collecting a classification.'),
      N(6, 'Takes each edge position e in turn.', 'Every edge must be classified.', 'e runs from 0 upwards, so both lists come out sorted.', 'Visiting in weight order would need a final sort.', 'Testing each element independently.'),
      N(7, 'Computes the MST weight with edge e left out.', 'If the best tree without e is dearer, every MST must contain e.', 'kruskal(e, -1) skips e; Infinity means the rest is disconnected.', 'Removing e from a copy of the list costs more.', 'The "remove it and see" test.'),
      N(8, 'Checks whether leaving e out made things worse.', 'Then no MST avoids e, so e is critical.', 'Infinity is larger than any weight, so a bridge counts too.', 'Comparing with >= would wrongly call tied edges critical.', 'Detecting a must-have element.'),
      N(9, 'Records e as critical.', 'Every MST contains it.', 'push appends the position.', 'Storing the edge itself would lose its position.', 'Recording a classification.'),
      N(10, 'Moves on to the next edge.', 'A critical edge is not also pseudo-critical, so the second test is skipped.', 'continue jumps to the next e.', 'An else block around the rest does the same.', 'Skipping work once an answer is known.'),
      N(12, 'Computes the MST weight with edge e taken first.', 'If a tree containing e can still be as cheap as base, some MST uses e.', 'kruskal(-1, e) adds e before all others.', 'Contracting e and running Kruskal on the rest is the same idea.', 'The "force it in and see" test.'),
      N(13, 'Records e as pseudo-critical when forcing it costs nothing.', 'Some MST uses e, but not all (e was not critical).', 'Compares forced with base and pushes e.', 'Skipping the critical test would mislabel critical edges as pseudo.', 'Recording a classification.'),
      N(15, 'Returns both lists, critical first.', 'That is the order the problem asks for.', 'Both are already sorted because e ran upwards.', 'Returning a label per edge would need converting.', 'Packaging the answer.'),
      N(16, 'Defines kruskal(skip, force): the MST weight with one edge skipped or forced.', 'The same routine answers all three kinds of question.', 'A nested function sees n, edges and order.', 'Three separate copies of Kruskal would repeat code.', 'Parameterising an algorithm.'),
      N(17, 'Makes every node its own group.', 'Kruskal joins groups one edge at a time.', 'root[x] = x means x leads its group.', 'Union by size keeps the trees shallow; at this size it is not needed.', 'Initialising union-find.'),
      N(18, 'Starts the tree weight at 0.', 'Each accepted edge adds its weight.', 'let, because it grows.', 'Collecting edges and summing later works too.', 'Accumulating a total.'),
      N(19, 'Starts parts, the number of separate groups, at n.', 'A spanning tree is complete when one group remains.', 'Each accepted edge lowers it by one.', 'Counting accepted edges up to n - 1 is equivalent.', 'Tracking connectivity.'),
      N(20, 'Walks k from -1 through the sorted order.', 'k = -1 is the slot for a forced edge, ahead of all others.', 'order[k] gives the next lightest edge.', 'Unshifting the forced edge into a copy of order also works.', 'Kruskal\'s main loop.'),
      N(21, 'Picks i: the forced edge at k = -1, otherwise the next in weight order.', 'A forced edge must be considered before any other.', 'force is -1 when nothing is forced.', 'Handling the forced edge before the loop needs duplicated code.', 'Choosing the next candidate edge.'),
      N(22, 'Skips an empty slot and the skipped edge.', 'i < 0 means nothing was forced; i === skip is the edge being tested.', 'continue moves to the next k.', 'Filtering order beforehand creates a new array each run.', 'Excluding one element from a run.'),
      N(23, 'Starts a at one end of edge i.', 'Its group leader is found by following root.', 'edges[i][0] is the first endpoint.', 'A find function would hide these steps.', 'Beginning a union-find lookup.'),
      N(24, 'Follows a upward while it is not a leader.', 'Two nodes are in one group exactly when their leaders match.', 'A node is a leader when root[a] === a.', 'Path compression would make later lookups shorter.', 'Finding a set representative.'),
      N(25, 'Steps a to its parent.', 'Moves one level closer to the leader.', 'Reads root[a] into a.', 'Recursion would do the same.', 'Climbing a union-find tree.'),
      N(27, 'Starts b at the other end of edge i.', 'Its leader is compared with a\'s.', 'edges[i][1] is the second endpoint.', 'A find function would hide these steps.', 'Beginning a union-find lookup.'),
      N(28, 'Follows b upward while it is not a leader.', 'The same lookup as for a.', 'A node is a leader when root[b] === b.', 'Path compression would make later lookups shorter.', 'Finding a set representative.'),
      N(29, 'Steps b to its parent.', 'Moves one level closer to the leader.', 'Reads root[b] into b.', 'Recursion would do the same.', 'Climbing a union-find tree.'),
      N(31, 'Skips edge i when both ends are already joined.', 'Adding it would close a cycle.', 'Equal leaders mean one group.', 'Checking reachability by search costs far more.', 'Kruskal\'s cycle test.'),
      N(32, 'Joins the two groups.', 'Edge i is accepted into the tree.', 'a\'s leader now points to b\'s.', 'Union by size would keep trees flatter.', 'Union in union-find.'),
      N(33, 'Adds the weight of edge i to the total.', 'The tree now contains this edge.', 'edges[i][2] is the weight.', 'Summing at the end needs the accepted edges stored.', 'Accumulating a tree\'s weight.'),
      N(34, 'Counts one group fewer.', 'Two groups became one.', 'parts-- lowers the count.', 'Counting edges up to n - 1 is equivalent.', 'Tracking connectivity.'),
      N(35, 'Stops once everything is one group.', 'No later edge could be accepted.', 'break leaves the loop early.', 'Running to the end gives the same weight, just slower.', 'Ending Kruskal early.'),
      N(37, 'Returns the weight, or Infinity when the groups never all joined.', 'Skipping a bridge leaves no spanning tree at all, which counts as worse than any weight.', 'parts === 1 means a spanning tree was built.', 'Returning -1 would compare wrongly with base.', 'Signalling "no spanning tree".'),
    ],
    complexity: { time: 'O(E²·α(n))', space: 'O(n + E)', reason: 'Up to 2E + 1 runs of Kruskal, each a pass over E sorted edges with union-find lookups; the order and one root array are kept.' },
  },
  optimal: {
    name: 'One Kruskal pass, deciding each weight group together',
    idea: 'Run Kruskal but take all edges of one weight at a time. An edge of the group whose ends are already joined by lighter edges is in no MST. The rest are in some MST. Among them, view each current group of nodes as one point: an edge is in every MST exactly when it is a bridge there, i.e. its two points are not joined by the other edges of the same weight. Then merge the whole group and go on.',
    watch: ['order', 'root', 'critical', 'pseudo', 's', 't', 'group', 'k', 'i', 'a', 'b', 'seen', 'stack', 'x', 'j', 'c', 'd', 'y', 'ra', 'rb'],
    listing: `function solve({ n, edges }) {
  const order = edges.map((_, i) => i).sort((p, q) => edges[p][2] - edges[q][2]);
  const root = Array.from({ length: n }, (_, i) => i);
  const critical = [];
  const pseudo = [];
  let s = 0;
  while (s < order.length) {
    let t = s;
    while (t < order.length && edges[order[t]][2] === edges[order[s]][2]) {
      t++;
    }
    const group = [];
    for (let k = s; k < t; k++) {
      const i = order[k];
      const a = find(edges[i][0]);
      const b = find(edges[i][1]);
      if (a !== b) group.push([i, a, b]);
    }
    for (const [i, a, b] of group) {
      const seen = new Set([a]);
      const stack = [a];
      while (stack.length > 0 && !seen.has(b)) {
        const x = stack.pop();
        for (const [j, c, d] of group) {
          if (j === i) continue;
          const y = c === x ? d : d === x ? c : -1;
          if (y !== -1 && !seen.has(y)) {
            seen.add(y);
            stack.push(y);
          }
        }
      }
      if (seen.has(b)) {
        pseudo.push(i);
      } else {
        critical.push(i);
      }
    }
    for (const [, a, b] of group) {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) root[ra] = rb;
    }
    s = t;
  }
  critical.sort((p, q) => p - q);
  pseudo.sort((p, q) => p - q);
  return [critical, pseudo];
  function find(x) {
    while (root[x] !== x) {
      x = root[x];
    }
    return x;
  }
}`,
    notes: [
      header,
      N(2, 'Lists the edge positions sorted by weight, lightest first.', 'Kruskal looks at edges from cheapest to dearest; positions name the edges in the answer.', 'map gives 0..E - 1, sort compares the weights edges[p][2].', 'Sorting the edges themselves would lose their positions.', 'Preparing Kruskal\'s order.'),
      N(3, 'Makes every node its own group.', 'Groups are joined as each weight class is processed.', 'root[x] = x means x leads its group.', 'Union by size keeps the trees shallow; at this size it is not needed.', 'Initialising union-find.'),
      N(4, 'Starts the list of critical edges.', 'Bridges inside a weight group go here.', 'An empty array, sorted at the end.', 'A label per edge would need a second pass.', 'Collecting a classification.'),
      N(5, 'Starts the list of pseudo-critical edges.', 'Usable edges with a same-weight alternative go here.', 'An empty array, sorted at the end.', 'A label per edge would need a second pass.', 'Collecting a classification.'),
      N(6, 'Sets s, the start of the current weight group in order, to 0.', 'Groups of equal weight are handled one at a time.', 's moves to the next group\'s start after each round.', 'Grouping with a Map from weight to edges works too.', 'Walking runs of equal keys in a sorted list.'),
      N(7, 'Repeats while edges remain.', 'Every weight group must be decided.', 'Ends when s passes the last edge.', 'A for loop over distinct weights is the same idea.', 'Processing runs one after another.'),
      N(8, 'Starts t at s, the run start.', 't will end just after the last edge with this weight.', 'let, because it advances.', 'Searching for the end with findIndex reads less directly.', 'Finding the end of a run.'),
      N(9, 'Advances t while the edge there has the same weight as the run\'s first.', 'All equal-weight edges compete with each other, so they are decided together.', 'Compares edges[order[t]][2] with edges[order[s]][2].', 'Handling edges one by one breaks the bridge test for ties.', 'Extending a run of equal keys.'),
      N(10, 'Moves t one place on.', 'This edge belongs to the run.', 't++ moves one position right.', 'A for loop with an empty body does the same less readably.', 'Extending a run.'),
      N(12, 'Starts group, the edges of this weight that join different groups.', 'Only these can be in any MST.', 'Each entry is [position, leader of one end, leader of the other].', 'Recomputing leaders later would see the groups after merging.', 'Contracting lighter edges.'),
      N(13, 'Walks k over this weight\'s run.', 'Each edge of the run is looked at once.', 'k runs from s to t - 1.', 'Slicing order first creates a copy.', 'Iterating over a run.'),
      N(14, 'Reads i, the edge position at k.', 'Its endpoints and position are needed.', 'Reads order[k], a position.', 'Writing order[k] everywhere reads worse.', 'Looking up the next edge.'),
      N(15, 'Finds a, the leader of the first endpoint\'s group.', 'Groups formed by lighter edges act as single points now.', 'Calls find on the first end.', 'Storing a group id per node would need relabelling.', 'Union-find lookup.'),
      N(16, 'Finds b, the leader of the second endpoint\'s group.', 'Compared with a to see whether the edge is useful.', 'Calls find on the second end.', 'The same lookup as for a.', 'Union-find lookup.'),
      N(17, 'Keeps the edge when it joins two different groups.', 'An edge inside one group would close a cycle of lighter-or-equal edges, so no MST uses it.', 'Pushes [i, a, b].', 'Keeping it would make it look pseudo-critical.', 'Discarding edges no MST can use.'),
      N(19, 'Takes each usable edge i of the group, with its group leaders a and b.', 'Each must be classified as critical or pseudo-critical.', 'for...of with destructuring.', 'Tarjan\'s bridge algorithm classifies all at once in linear time.', 'Testing each element.'),
      N(20, 'Starts seen with a.', 'A search from a over the other same-weight edges tells whether b can be reached without i.', 'A Set of group leaders.', 'A boolean array over nodes works too.', 'Starting a reachability search.'),
      N(21, 'Starts the search stack with a.', 'Depth-first order is enough for reachability.', 'An array used as a stack.', 'A queue gives the same set.', 'Starting a depth-first search.'),
      N(22, 'Repeats while points remain to explore.', 'Every point reachable from a must be found.', 'Ends when the stack is empty or b has been reached.', 'Searching on after b is found would only waste steps.', 'The depth-first search loop.'),
      N(23, 'Takes the most recent point x.', 'Its neighbours over same-weight edges are examined.', 'pop removes the top of the stack.', 'shift would make it a BFS.', 'Taking the next point.'),
      N(24, 'Looks at every edge j of the group as a possible step from x.', 'Only same-weight edges matter: anything heavier comes too late to replace i.', 'Each entry gives its two leaders c and d.', 'An adjacency map per group would avoid the full scan.', 'Scanning an edge list.'),
      N(25, 'Ignores edge i itself.', 'The question is whether a and b are joined without i.', 'continue skips to the next j.', 'Removing i from a copy of group costs more.', 'Excluding the edge under test.'),
      N(26, 'Sets y to the far end of edge j when it touches x, else -1.', 'Only edges at x lead anywhere from x.', 'A two-way conditional on c and d.', 'Two separate if statements say the same.', 'Moving along an undirected edge.'),
      N(27, 'Checks that edge j touches x and leads somewhere new.', 'Each point is explored once.', 'y !== -1 and not yet in seen.', 'Without the seen test the search could loop.', 'Avoiding revisits.'),
      N(28, 'Marks y as reached.', 'It is joined to a without using i.', 'Set.add puts y in seen.', 'Marking on pop instead would queue duplicates.', 'Recording a visit.'),
      N(29, 'Pushes y to be explored.', 'Its own edges may reach further.', 'Array push onto the top.', 'Recursion would do the same.', 'Growing a depth-first search.'),
      N(33, 'Checks whether b was reached without edge i.', 'Then another same-weight edge can replace i, so not every MST needs it.', 'seen.has(b) after the search.', 'Comparing component counts with and without i is the same test.', 'The bridge test.'),
      N(34, 'Records i as pseudo-critical.', 'It is usable but replaceable.', 'push appends the position.', 'Storing the edge would lose its position.', 'Recording a classification.'),
      N(36, 'Records i as critical.', 'It is the only same-weight link between its two groups, a bridge.', 'push appends the position.', 'Storing the edge would lose its position.', 'Recording a classification.'),
      N(39, 'Takes each usable edge of the group again, by its leaders.', 'After classifying, the whole group is merged before heavier edges.', 'The hole in [, a, b] skips the position.', 'Merging during classification would change the leaders mid-test.', 'Applying a batch of unions.'),
      N(40, 'Finds the current leader of a.', 'Earlier merges in this loop may have moved it.', 'Calls find on a again.', 'Using a directly could join the wrong roots.', 'Union-find lookup.'),
      N(41, 'Finds the current leader of b.', 'The same reason as for a.', 'Calls find on b again.', 'Using b directly could join the wrong roots.', 'Union-find lookup.'),
      N(42, 'Joins the two groups when they are still apart.', 'Heavier edges must see these nodes as one point.', 'root[ra] = rb points one leader at the other.', 'Union by size would keep trees flatter.', 'Union in union-find.'),
      N(44, 'Moves s to the next weight group.', 't is the first edge of a different weight.', 's = t starts the next run.', 'Recomputing from scratch would repeat work.', 'Advancing to the next run.'),
      N(46, 'Sorts the critical positions in increasing order.', 'Edges were found in weight order, but the answer wants position order.', 'A numeric comparator.', 'sort() without it would sort as text (10 before 2).', 'Normalising output order.'),
      N(47, 'Sorts the pseudo-critical positions in increasing order.', 'The same reason as for the critical list.', 'A numeric comparator.', 'sort() without it would sort as text.', 'Normalising output order.'),
      N(48, 'Returns both lists, critical first.', 'That is the order the problem asks for.', 'An array of two arrays.', 'A label per edge would need converting.', 'Packaging the answer.'),
      N(49, 'Defines find(x), which returns the leader of the group of x.', 'Group leaders identify contracted points.', 'A nested function sharing root.', 'Path compression would shorten later calls.', 'Union-find lookup.'),
      N(50, 'Climbs while x is not a leader.', 'The leader is the node pointing to itself.', 'Compares root[x] with x.', 'Recursion would do the same.', 'Finding a set representative.'),
      N(51, 'Steps x to its parent.', 'Moves one level closer to the leader.', 'Reads root[x] into x.', 'Recursion would do the same.', 'Climbing a union-find tree.'),
      N(53, 'Returns the leader.', 'Callers compare or join leaders.', 'x is now a root.', 'Returning the depth too would help union by rank.', 'Ending a lookup.'),
    ],
    complexity: { time: 'O(E log E + Σ g²)', space: 'O(n + E)', reason: 'Sorting dominates; each weight group of g usable edges runs g small searches over its own g edges (Tarjan\'s bridge search would make that O(g) per group).' },
  },
  teaching: {
    statement: 'You are given a connected, undirected graph with n nodes and weighted edges, the edges numbered by their position in the input. A minimum spanning tree (MST) connects all nodes without cycles at the least total weight; there may be several. Report the edges that belong to every MST (critical) and the edges that belong to at least one MST but not all of them (pseudo-critical), each list sorted by position, critical first.',
    inputFormat: 'n: the number of nodes. edges: one line "u v w" per edge, with u ≠ v and no pair repeated; the graph is connected.',
    outputFormat: 'Two lists of edge positions in increasing order: critical, then pseudo-critical. Either may be empty.',
    intuition: 'Kruskal makes all its real choices among edges of equal weight. Before a weight is reached, lighter edges have already glued nodes into groups. An edge of this weight inside a group is never useful; an edge between groups is useful, and it is unavoidable exactly when no other edge of the same weight connects the same two sides — a bridge among the same-weight edges.',
    bruteForce: 'For each edge, run Kruskal without it (heavier or disconnected → critical) and with it forced first (same weight → pseudo-critical): O(E²·α).',
    optimal: 'Process edges in weight groups; drop edges inside one group, classify the rest by a bridge test on the contracted graph of that weight, then merge: O(E log E) plus the bridge tests.',
    edgeCases: ['A tree → every edge is critical.', 'All weights equal on a cycle → every cycle edge is pseudo-critical.', 'An edge heavier than a whole alternative path → in neither list.', 'A bridge of the graph → critical, because leaving it out disconnects the graph.'],
    mistakes: ['Treating "removing the edge disconnects the graph" as an error instead of as critical.', 'Calling an edge pseudo-critical without first ruling out critical, so critical edges appear in both lists.', 'Comparing with >= instead of > when testing removal, which marks tied edges critical.', 'Returning edges in weight order instead of position order.'],
    hints: ['What happens to the MST weight if a critical edge is removed?', 'How can you force Kruskal to take a particular edge?', 'Which choices does Kruskal actually make, and between edges of what weights?'],
    interview: 'Start with the removal/forcing test (simple, O(E²α) is fine for E ≤ 200), then explain the weight-group view and the link to bridges for a near-linear solution. Be clear about the definitions and output order.',
  },
  examples: [
    { name: 'Ties between weights', raw: { n: '5', edges: '0 1 1\n1 2 1\n2 3 2\n0 3 2\n0 4 3\n3 4 3' }, why: 'The weight-1 edges are critical, while the weight-2 pair and the weight-3 pair each tie, so those four are pseudo-critical.' },
    { name: 'A heavy shortcut', raw: { n: '3', edges: '0 1 1\n1 2 1\n0 2 5' }, why: 'Edge 2 joins nodes already joined by lighter edges, so it is in no MST and appears in neither list.' },
    { name: 'A tree', raw: { n: '4', edges: '0 1 5\n1 2 2\n1 3 7' }, why: 'With no alternatives every edge is critical; leaving any out disconnects the graph.' },
    { name: 'Equal-weight square', raw: { n: '4', edges: '0 1 1\n1 2 1\n2 3 1\n0 3 1' }, why: 'Any three of the four edges form an MST, so all four are pseudo-critical.' },
    { name: 'Two nodes', raw: { n: '2', edges: '0 1 4' }, why: 'The smallest graph: one edge, which is critical.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 2 : randInt(rand, 3, MAX_N);
    const maxW = rand() < 0.3 ? 2 : randInt(rand, 3, MAX_W);
    const have = new Set<string>();
    const lines: string[] = [];
    const add = (u: number, v: number): void => {
      const key = `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
      if (u === v || have.has(key)) return;
      have.add(key);
      lines.push(`${S(u)} ${S(v)} ${S(randInt(rand, 1, maxW))}`);
    };
    for (let v = 1; v < n; v++) add(randInt(rand, 0, v - 1), v);
    const extra = rand() < 0.5 ? randInt(rand, 0, 2) : randInt(rand, 0, MAX_E - (n - 1));
    for (let k = 0; k < extra * 2 && lines.length < MAX_E; k++) add(randInt(rand, 0, n - 1), randInt(rand, 0, n - 1));
    return { n: S(n), edges: lines.join('\n') };
  },
});
