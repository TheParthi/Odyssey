import type { Parsed, Viz } from '../../../types.js';
import { edgePairs, edgeText, graphViz, type Edge } from '../../graph/kit.js';
import { N, S, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly values: number[];
}

const header = solveNote(
  'returns the largest XOR of two subtree sums, taken from two subtrees that share no node, when the tree is rooted at node 0 (0 if no such pair exists)',
  'n, edges and values',
  'A plain function with small inner helpers; they share the arrays built at the top.',
  'Tree questions where every node stands for a whole branch, here combined with a bitwise trie.',
);

/** The tree drawn as a graph: each node's subtree sum (as far as computed) under it. */
function treePic(input: In, v: Readonly<Record<string, unknown>>): Viz {
  const sum = Array.isArray(v['sum']) ? (v['sum'] as number[]) : [];
  const cur = typeof v['u'] === 'number' ? v['u'] : typeof v['a'] === 'number' && v['a'] >= 0 ? v['a'] : null;
  const other = typeof v['v'] === 'number' && v['v'] >= 0 && v['v'] < input.n ? v['v'] : null;
  const best = typeof v['best'] === 'number' ? v['best'] : 0;
  return graphViz(input.n, input.edges, {
    current: cur,
    dist: Array.from({ length: input.n }, (_, i) => (sum[i] !== undefined && sum[i] !== 0 ? sum[i] : null)),
    settled: other === null ? [] : [other],
    frontier: [`best ${S(best)}`],
    frontierLabel: 'best XOR so far',
    edge: cur !== null && other !== null && input.edges.some(([x, y]) => (x === cur && y === other) || (x === other && y === cur)) ? [cur, other] : null,
  });
}

function parseTree(raw: Readonly<Record<string, string>>): Parsed<In> {
  const n = intValue(raw['n'], 'n', 2, 8);
  if (!n.ok) return n;
  const e = edgePairs(raw['edges'], 'edges', n.input, { maxEdges: n.input - 1, directed: false });
  if (!e.ok) return e;
  if (e.input.length !== n.input - 1) return err('edges', `A tree with ${S(n.input)} nodes has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} were given.`);
  const seen = new Set<number>([0]);
  const stack = [0];
  while (stack.length > 0) {
    const u = stack.pop() ?? 0;
    for (const [a, b] of e.input) {
      const w = a === u ? b : b === u ? a : -1;
      if (w >= 0 && !seen.has(w)) {
        seen.add(w);
        stack.push(w);
      }
    }
  }
  if (seen.size !== n.input) return err('edges', 'The edges do not connect every node, so they do not form one tree.');
  const vals = intList(raw['values'], 'values', { min: 1, max: 8, lo: 1, hi: 120 });
  if (!vals.ok) return vals;
  if (vals.input.length !== n.input) return err('values', `Give exactly one value per node: ${S(n.input)} values.`);
  return { ok: true, input: { n: n.input, edges: e.input, values: vals.input } };
}

export const maximumXorOfTwoNonOverlappingSubtrees = problem<In, number>({
  id: 'maximum-xor-of-two-non-overlapping-subtrees',
  title: 'Maximum XOR of Two Non Overlapping Subtrees',
  source: restCredit(437, 'Maximum XOR of Two Non Overlapping Subtrees', [
    page('TakeUForward practice page: "Maximum XOR of Two Non Overlapping Subtrees"', 'https://takeuforward.org/practice/dsa/maximum-xor-of-two-non-overlapping-subtrees'),
    doocs(2479, 'Maximum XOR of Two Non-Overlapping Subtrees'),
    leetcode('maximum-xor-of-two-non-overlapping-subtrees', 2479, 'Maximum XOR of Two Non-Overlapping Subtrees'),
  ]),
  family: 'trie',
  catalogueIds: ['t0437'],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: 'A whole number from 2 to 8. Nodes are numbered 0 to n − 1, and node 0 is the root.' },
    { name: 'edges', label: 'Edges', hint: 'Exactly n − 1 pairs like 0-1, 1-2 (either direction), forming one tree.', multiline: true },
    { name: 'values', label: 'Values', hint: 'n whole numbers from 1 to 120, the value of node 0 first.' },
  ],
  limits: '2–8 nodes; n − 1 edges forming one tree; values 1–120, so every subtree sum is below 1024 and fits in 10 bits. (The original allows 50,000 nodes and values up to 10⁹, whose sums need about 46 bits; this size keeps every step readable and inside JavaScript\'s 32-bit bitwise operators.)',
  parse: (raw) => parseTree(raw),
  oracle({ n, edges, values }) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
      adj[a]?.push(b);
      adj[b]?.push(a);
    }
    const members: Array<Set<number>> = Array.from({ length: n }, () => new Set<number>());
    const fill = (u: number, p: number): Set<number> => {
      const own = members[u] ?? new Set<number>();
      own.add(u);
      for (const w of adj[u] ?? []) if (w !== p) for (const x of fill(w, u)) own.add(x);
      return own;
    };
    fill(0, -1);
    const total = members.map((m) => [...m].reduce((acc, x) => acc + (values[x] ?? 0), 0));
    let best = 0;
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const ma = members[a] ?? new Set<number>();
        const mb = members[b] ?? new Set<number>();
        if (a !== b && ![...ma].some((x) => mb.has(x))) best = Math.max(best, (total[a] ?? 0) ^ (total[b] ?? 0));
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: (v, input) => treePic(input, v),
  brute: {
    name: 'Every pair of nodes, ancestor check by climbing',
    idea: 'Root the tree at 0 and record each node\'s parent. Add every value to the sums of all its ancestors. Then try every pair of nodes: their subtrees share no node exactly when neither node is an ancestor of the other, which a climb up the parent links can check. Keep the largest XOR of the two sums.',
    watch: ['k', 'u', 'v', 'x', 'a', 'apart', 'best', 'parent', 'sum'],
    listing: `function solve({ n, edges, values }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  for (let k = 0; k < order.length; k++) {
    for (const v of adj[order[k]]) {
      if (v !== 0 && parent[v] === -1) {
        parent[v] = order[k];
        order.push(v);
      }
    }
  }
  const sum = new Array(n).fill(0);
  for (let x = 0; x < n; x++) {
    for (let a = x; a !== -1; a = parent[a]) {
      sum[a] += values[x];
    }
  }
  let best = 0;
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      const apart = !isAbove(parent, u, v) && !isAbove(parent, v, u);
      if (apart) {
        best = Math.max(best, sum[u] ^ sum[v]);
      }
    }
  }
  return best;
}
function isAbove(parent, a, b) {
  for (let x = b; x !== -1; x = parent[x]) {
    if (x === a) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'The edges come as a flat list; walking the tree needs each node\'s neighbours.', 'Array.from builds n separate empty arrays.', 'new Array(n).fill([]) would share one array between all nodes.', 'Building adjacency lists for a graph or tree.'),
      N(3, 'Takes the next edge, a–b.', 'Each edge must be recorded at both ends.', 'Destructures the pair from the edge list.', 'An index loop works the same.', 'Reading an edge list.'),
      N(4, 'Records b as a neighbour of a.', 'The tree is undirected: an edge can be walked either way.', 'Pushes b onto adj[a].', 'A matrix of booleans would cost n² memory.', 'Filling adjacency lists.'),
      N(5, 'Records a as a neighbour of b.', 'The other direction of the same edge.', 'Pushes a onto adj[b].', 'Skipping it would make the tree look directed.', 'Filling adjacency lists.'),
      N(7, 'Marks every node as having no parent yet.', 'Rooting the tree at 0 gives every other node exactly one parent.', '-1 means "none yet"; the root keeps -1 for good.', 'A separate visited array would hold the same fact twice.', 'Rooting a tree by recording parents.'),
      N(8, 'Starts the visiting order with the root, node 0.', 'The problem roots the tree at node 0.', 'order works as a queue: nodes are read from the front by index k.', 'A recursive walk would find the same parents.', 'Breadth-first search with an index instead of shift.'),
      N(9, 'Takes the next node in the visiting order.', 'Each visited node hands its parent link to its unvisited neighbours.', 'k moves forward while order keeps growing.', 'Using order.shift() would re-index the array each time.', 'The loop of a breadth-first search.'),
      N(10, 'Looks at each neighbour v of that node.', 'A neighbour is either the node\'s parent or one of its children.', 'A for…of loop over adj[order[k]].', 'Nothing simpler lists the neighbours.', 'Expanding a node in a search.'),
      N(11, 'Checks that v is not the root and has no parent yet.', 'Then v is a child of the current node, seen for the first time.', 'The root is excluded because its parent stays -1 forever.', 'A separate seen array would avoid the special case for the root.', 'Avoiding revisits in a search.'),
      N(12, 'Records the current node as v\'s parent.', 'The climb in isAbove follows these links upward.', 'parent[v] gets order[k].', 'Storing depth too would allow a faster ancestor test.', 'Building parent links.'),
      N(13, 'Adds v to the visiting order.', 'v\'s own children are found when its turn comes.', 'Pushes v onto order.', 'Visiting v at once (depth first) would also work.', 'Enqueueing in a breadth-first search.'),
      N(17, 'Creates the subtree sums, all 0.', 'sum[a] will be the total value of a\'s whole subtree.', 'An array of n zeros.', 'A recursive post-order sum is the faster way; this version climbs instead.', 'Accumulating totals per node.'),
      N(18, 'Takes each node x whose value must be counted.', 'x\'s value belongs to the subtree of x and of every ancestor of x.', 'x runs over every node.', 'Summing children into parents needs a bottom-up order; this needs none.', 'Distributing each item to all its groups.'),
      N(19, 'Climbs from x up to the root, one parent at a time.', 'Every node on this path has x inside its subtree.', 'a starts at x and follows parent links until -1.', 'Storing the path would use more memory for the same climb.', 'Walking to the root along parent links.'),
      N(20, 'Adds x\'s value to a\'s subtree sum.', 'a is x itself or an ancestor of x.', 'sum[a] grows by values[x].', 'This costs O(depth) per node, which is why it is the slow way.', 'Adding an item to every group that contains it.'),
      N(23, 'Starts the best XOR at 0.', 'If no two subtrees are apart (a path from the root), the answer is 0.', 'best only grows from here.', 'Starting at -1 would need a final fix-up for that case.', 'A running maximum with the problem\'s default.'),
      N(24, 'Picks the first node u of a pair.', 'Every pair of subtrees is named by its two top nodes.', 'u runs over every node.', 'Choosing subtrees any other way would repeat pairs.', 'The outer loop of an all-pairs search.'),
      N(25, 'Picks the second node v, after u.', 'Each unordered pair is tried once.', 'v runs from u + 1 to n − 1.', 'Starting at 0 would try each pair twice.', 'Enumerating unordered pairs.'),
      N(26, 'Works out whether the two subtrees are apart.', 'They overlap exactly when one top node is an ancestor of the other.', 'Two isAbove calls; && skips the second when the first already finds an overlap.', 'Comparing entry and exit times of a DFS answers the same in O(1).', 'Testing ancestry in a rooted tree.'),
      N(27, 'Checks whether the subtrees share no node.', 'Only non-overlapping pairs may be scored.', 'Reads the flag computed on the line above.', 'Calling isAbove inside the condition would hide the climb in a test.', 'Filtering candidate pairs.'),
      N(28, 'Keeps the larger of best and this pair\'s XOR.', 'The goal is the largest XOR over all valid pairs.', '^ is bitwise XOR of the two sums; Math.max keeps the larger value.', 'Storing the pair as well would show which subtrees win.', 'Updating a running maximum.'),
      N(32, 'Returns the best XOR found.', 'Every pair of nodes has been tried.', 'best stays 0 when no pair was apart.', 'Returning the pair would answer a different question.', 'The end of an exhaustive search.'),
      N(34, 'Starts isAbove: is node a an ancestor of node b (or b itself)?', 'Two subtrees overlap exactly when one top is an ancestor of the other.', 'Climbs from b towards the root looking for a.', 'Precomputed DFS entry and exit times would answer in O(1).', 'Ancestor tests in a rooted tree.'),
      N(35, 'Climbs from b one parent at a time.', 'Every ancestor of b lies on this path.', 'x starts at b and follows parent links until -1.', 'Jump pointers (binary lifting) would climb faster.', 'Walking to the root along parent links.'),
      N(36, 'Checks whether the climb has reached a.', 'Meeting a on the way up means a is above b.', 'A plain comparison of node numbers.', 'Comparing depths first would let the climb stop sooner.', 'Searching along a path.'),
      N(37, 'Answers true: a is an ancestor of b.', 'The two subtrees overlap.', 'Returns at once.', 'Finishing the climb would only waste steps.', 'Early exit on a find.'),
      N(40, 'Answers false: a is not above b.', 'The climb reached the root without meeting a.', 'Reached only after the loop ends.', 'A flag would do the same with more lines.', 'The "not found" ending of a search.'),
    ],
    complexity: { time: 'O(n²·h)', space: 'O(n)', reason: 'Each of the n(n − 1)/2 pairs climbs up to h parent links twice, and the sums climb h links per node; parents, order and sums take O(n).' },
  },
  optimal: {
    name: 'DFS with a binary trie of finished subtrees',
    idea: 'Compute every subtree sum in one post-order pass. Then walk the tree again: on entering a node, ask a binary trie for the best XOR partner among subtrees already finished (they never overlap this one, and ancestors are not finished yet); on leaving the node, put its own sum into the trie.',
    watch: ['u', 'v', 'x', 'b', 'bit', 'node', 'res', 'best', 'kids.length', 'sum'],
    listing: `function solve({ n, edges, values }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const sum = new Array(n).fill(0);
  const kids = [[0, 0]];
  let best = 0;
  function total(u, p) {
    sum[u] = values[u];
    for (const v of adj[u]) {
      if (v !== p) {
        sum[u] += total(v, u);
      }
    }
    return sum[u];
  }
  function insert(x) {
    let node = 0;
    let bit = 0;
    for (let b = 9; b >= 0; b--) {
      bit = (x >> b) & 1;
      if (kids[node][bit] === 0) {
        kids[node][bit] = kids.length;
        kids.push([0, 0]);
      }
      node = kids[node][bit];
    }
  }
  function query(x) {
    if (kids.length === 1) {
      return 0;
    }
    let node = 0;
    let res = 0;
    let bit = 0;
    for (let b = 9; b >= 0; b--) {
      bit = (x >> b) & 1;
      if (kids[node][1 - bit] !== 0) {
        res |= 1 << b;
        node = kids[node][1 - bit];
      } else {
        node = kids[node][bit];
      }
    }
    return res;
  }
  function walk(u, p) {
    best = Math.max(best, query(sum[u]));
    for (const v of adj[u]) {
      if (v !== p) {
        walk(v, u);
      }
    }
    insert(sum[u]);
  }
  total(0, -1);
  walk(0, -1);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every node.', 'Both tree walks need each node\'s neighbours.', 'Array.from builds n separate empty arrays.', 'new Array(n).fill([]) would share one array between all nodes.', 'Building adjacency lists for a tree.'),
      N(3, 'Takes the next edge, a–b.', 'Each edge must be recorded at both ends.', 'Destructures the pair from the edge list.', 'An index loop works the same.', 'Reading an edge list.'),
      N(4, 'Records b as a neighbour of a.', 'The tree is undirected: an edge can be walked either way.', 'Pushes b onto adj[a].', 'A matrix of booleans would cost n² memory.', 'Filling adjacency lists.'),
      N(5, 'Records a as a neighbour of b.', 'The other direction of the same edge.', 'Pushes a onto adj[b].', 'Skipping it would make the tree look directed.', 'Filling adjacency lists.'),
      N(7, 'Creates the subtree sums, all 0 for now.', 'sum[u] will be the total value of u\'s whole subtree.', 'An array of n zeros, filled by total.', 'Recomputing a sum each time it is needed would repeat work.', 'Storing a per-node result of a tree walk.'),
      N(8, 'Creates the binary trie with only its root.', 'Each node holds two child numbers: for bit 0 and for bit 1; 0 means "no child" (the root is never a child).', 'An array of [zero-child, one-child] pairs.', 'Objects with left/right fields work too, but pairs index directly by the bit.', 'A bitwise trie for maximum-XOR queries.'),
      N(9, 'Starts the best XOR at 0.', 'If no two subtrees are apart, the answer is 0.', 'best only grows from here.', 'Starting at -1 would need a fix-up at the end.', 'A running maximum with the problem\'s default.'),
      N(10, 'Starts total: the sum of u\'s subtree, with p as u\'s parent.', 'A subtree sum is the node\'s value plus its children\'s subtree sums.', 'A recursive post-order walk; p stops it from walking back up.', 'Climbing from every node to the root (the brute force) costs O(n·h).', 'Post-order aggregation on a tree.'),
      N(11, 'Starts u\'s sum with its own value.', 'The children\'s sums are added below.', 'sum[u] gets values[u].', 'Adding values[u] at the end would work the same.', 'Initialising an accumulator.'),
      N(12, 'Looks at each neighbour v of u.', 'Every neighbour except the parent is a child.', 'A for…of loop over adj[u].', 'A stored children list would avoid the parent check.', 'Visiting children in a rooted walk.'),
      N(13, 'Checks that v is not u\'s parent.', 'Walking back to the parent would loop forever.', 'Compares v with p (the root has p = -1).', 'A visited array would do the same with more memory.', 'Avoiding the parent in an undirected tree walk.'),
      N(14, 'Adds the child\'s whole subtree sum to u\'s.', 'u\'s subtree is u plus the subtrees of all its children.', 'Calls total on the child, which returns its sum.', 'Adding values[v] only would miss the deeper nodes.', 'Combining children\'s results.'),
      N(17, 'Returns u\'s finished subtree sum.', 'The parent adds it to its own sum.', 'sum[u] is now final.', 'Returning nothing and reading sum[v] in the parent also works.', 'Returning a post-order result.'),
      N(19, 'Starts insert: put the number x into the bit trie.', 'Later queries look for partners among the inserted sums.', 'Walks 10 bit levels, from bit 9 (value 512) down to bit 0.', 'A plain list of sums would make each query O(n).', 'Inserting a number into a binary trie.'),
      N(20, 'Starts at the trie root.', 'Every number is spelled from the root.', 'node is set to 0, the index of the root.', 'Nothing else is a valid start.', 'Starting a trie walk.'),
      N(21, 'Declares bit, the current bit of x.', 'Each level of the trie stands for one bit position.', 'Declared before the loop so it stays visible on every step.', 'Declaring it inside the loop works too, but costs on every recorded step.', 'A loop variable kept outside the loop.'),
      N(22, 'Goes through bit positions from high to low.', 'High bits matter most for a large XOR, so the trie is ordered from the top bit.', 'b runs from 9 down to 0; sums stay below 1024 = 2¹⁰.', 'Going from low to high would make greedy choices on the least important bits.', 'Most-significant-bit-first tries.'),
      N(23, 'Reads bit b of x.', 'It decides which child to follow or create.', 'Shift right by b, then & 1 keeps the lowest bit.', 'x & (1 << b) gives a power of two, not 0 or 1.', 'Extracting one bit.'),
      N(24, 'Checks whether the child for this bit is missing.', 'A missing child must be created before stepping into it.', '0 means no child, since the root is never anyone\'s child.', 'Using -1 or null for "none" would work as well.', 'Insert-if-missing in a trie.'),
      N(25, 'Links this bit to a new node number.', 'The new node takes the next free index.', 'kids.length is the index the next push will use.', 'Pushing first and using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(26, 'Creates the new node with no children.', 'Lower bits will hang below it.', 'Pushes the pair [0, 0].', 'Objects with two fields would do the same.', 'Growing a flat trie.'),
      N(28, 'Steps down to the child for this bit.', 'The next lower bit is placed below this one.', 'Reads kids[node][bit].', 'Nothing else moves the cursor.', 'Walking one level down a trie.'),
      N(31, 'Starts query: the best XOR of x with any number in the trie.', 'This is the best partner for x among subtrees already finished.', 'Greedy walk from the top bit, preferring the opposite bit each time.', 'XOR with every stored number costs O(n) per query.', 'Maximum-XOR lookup in a binary trie.'),
      N(32, 'Checks whether the trie is still empty.', 'With no finished subtree there is no partner yet.', 'An empty trie has only its root.', 'Walking anyway would follow missing children.', 'Guarding a query on an empty structure.'),
      N(33, 'Returns 0: no partner, so nothing to improve.', '0 never beats the current best, which is at least 0.', 'Returns at once.', 'Returning -1 would need special handling by the caller.', 'A neutral answer for an empty search.'),
      N(35, 'Starts at the trie root.', 'Every stored number is spelled from the root.', 'node is set to 0, the index of the root.', 'Nothing else is a valid start.', 'Starting a trie walk.'),
      N(36, 'Starts the XOR result at 0.', 'Bits are switched on one by one as the walk finds opposite bits.', 'res collects the answer from the top bit down.', 'Recomputing the partner number and XORing at the end also works.', 'Building a number bit by bit.'),
      N(37, 'Declares bit, the current bit of x.', 'Each level compares one bit.', 'Declared before the loop so it stays visible on every step.', 'Declaring it in the loop works too.', 'A loop variable kept outside the loop.'),
      N(38, 'Goes through bit positions from high to low.', 'Winning a higher bit beats any combination of lower bits.', 'b runs from 9 down to 0.', 'Going low to high would make the greedy choice wrong.', 'Greedy, most significant bit first.'),
      N(39, 'Reads bit b of x.', 'The best partner has the opposite bit here, if one exists.', 'Shift right by b, then & 1.', 'x & (1 << b) gives a power of two, not 0 or 1.', 'Extracting one bit.'),
      N(40, 'Checks whether some stored number has the opposite bit here.', 'Opposite bits make this bit of the XOR 1.', 'Looks for the child under 1 - bit; 0 means none.', 'Testing both children explicitly reads the same.', 'Greedy choice in a binary trie.'),
      N(41, 'Switches bit b on in the result.', 'The chosen partner differs from x at this bit.', '|= with 1 << b sets just that bit.', 'Adding 2^b with + works the same here.', 'Setting one bit.'),
      N(42, 'Follows the opposite-bit child.', 'The search continues among numbers that won this bit.', 'node becomes kids[node][1 - bit].', 'Following the same bit would lose this bit of the XOR.', 'Walking one level down a trie.'),
      N(44, 'Follows the same-bit child, since no opposite exists.', 'This bit of the XOR must be 0; lower bits may still help.', 'node becomes kids[node][bit], which exists because every number has some bit here.', 'Stopping here would miss the lower bits.', 'Falling back in a greedy walk.'),
      N(47, 'Returns the largest XOR x can make with a stored sum.', 'Every bit was chosen greedily from the top.', 'res is that XOR.', 'Returning the partner instead would need it rebuilt.', 'Ending a trie query.'),
      N(49, 'Starts walk: visit u (whose parent is p) in depth-first order.', 'Entering and leaving nodes in DFS order decides which subtrees are in the trie.', 'Query on entry, recurse into children, insert on leaving.', 'Querying after the children would pair u with its own descendants.', 'Using DFS order to separate disjoint subtrees.'),
      N(50, 'Pairs u\'s subtree with the best finished subtree so far.', 'Every finished subtree lies outside u\'s subtree, and no ancestor of u is finished yet.', 'query gives the best XOR partner; Math.max keeps the overall best.', 'Querying at exit would see u\'s own children, which overlap u.', 'Matching each item with everything finished before it.'),
      N(51, 'Looks at each neighbour v of u.', 'Children must be visited before u is finished.', 'A for…of loop over adj[u].', 'A stored children list would avoid the parent check.', 'Visiting children in a rooted walk.'),
      N(52, 'Checks that v is not u\'s parent.', 'Going back up would revisit nodes.', 'Compares v with p.', 'A visited array does the same with more memory.', 'Avoiding the parent in an undirected tree walk.'),
      N(53, 'Visits the child v and its whole subtree.', 'Each child\'s subtree is finished, and inserted, before the next child starts.', 'A recursive call with u as the parent.', 'An explicit stack would avoid deep recursion on huge trees.', 'Depth-first recursion.'),
      N(56, 'Puts u\'s subtree sum into the trie.', 'u is finished, so its subtree can no longer overlap anything entered later.', 'Calls insert with sum[u].', 'Inserting at entry would let u pair with its own descendants.', 'Making a result available after it is complete.'),
      N(58, 'Computes every subtree sum, from the root 0.', 'walk needs all sums before it starts.', '-1 stands for "no parent" at the root.', 'Computing sums inside walk would be too late for queries.', 'A first pass to precompute values.'),
      N(59, 'Runs the pairing walk from the root.', 'Every non-overlapping pair is met: the one finished first is in the trie when the other is entered.', 'Starts the DFS at node 0 with no parent.', 'Starting elsewhere would change the rooting.', 'A second pass that uses the precomputed values.'),
      N(60, 'Returns the best XOR found.', 'Every node was paired with all subtrees finished before it.', 'best stays 0 when no two subtrees are apart.', 'Returning the pair would answer a different question.', 'The end of the search.'),
    ],
    complexity: { time: 'O(n·B)', space: 'O(n·B)', reason: 'Both walks visit each node once, and each insert and query walks B bit levels (10 here, about 46 for the original sums). The trie holds at most n·B nodes.' },
  },
  teaching: {
    statement: 'You are given a tree with n nodes numbered 0 to n − 1, rooted at node 0, and a value for every node. The subtree of a node is that node with everything below it, and its sum is the total of those values. Pick two subtrees that share no node and take the bitwise XOR of their two sums. Return the largest XOR you can make, or 0 if no two subtrees are separate.',
    inputFormat: 'n: the number of nodes. edges: n − 1 pairs a-b joining two nodes (either direction). values: one positive whole number per node, node 0 first.',
    outputFormat: 'One whole number: the largest XOR of two separate subtree sums, or 0 when every pair of subtrees overlaps.',
    intuition: 'Two subtrees are separate exactly when neither top node is above the other. In a depth-first walk, a subtree finished before a node is entered is always separate from that node\'s subtree. So keep the finished sums in a binary trie and, on entering each node, ask the trie for its best XOR partner.',
    bruteForce: 'Root the tree, compute subtree sums by climbing from every node, then try every pair of nodes, checking that neither is an ancestor of the other: O(n²·h).',
    optimal: 'One post-order pass for the sums, then a DFS that queries a binary trie on entering a node and inserts its sum on leaving: O(n·B) for B bits.',
    edgeCases: ['A path from the root: every pair of subtrees is nested, so the answer is 0.', 'Two nodes only: the subtrees always overlap, so the answer is 0.', 'Edges may be written in either direction; the root is still node 0.', 'Large values make the sums need many bits: the original needs about 46, beyond 32-bit operators, so it uses 64-bit integers.'],
    mistakes: ['Pairing a node with its own descendants by querying after visiting children, or inserting before them.', 'Treating each node\'s value, instead of its subtree sum, as the number to XOR.', 'Using 32-bit XOR on sums that can exceed 2³¹ in the original limits.'],
    hints: ['When exactly do two subtrees in a rooted tree share no node?', 'In a depth-first walk, which subtrees are certainly separate from the node you are just entering?', 'Which structure finds the best XOR partner for a number among many stored numbers?'],
    interview: 'Clarify that the tree is rooted at 0 and that "subtree" means a node and all its descendants. Give the pair-check baseline, then the DFS with a max-XOR binary trie (query on entry, insert on exit). Mention the bit width the sums need.',
  },
  examples: [
    { name: 'Two branches', raw: { n: '6', edges: '0-1, 0-2, 1-3, 1-4, 2-5', values: '3, 7, 2, 5, 9, 4' }, why: 'Node 1\'s subtree (sum 21) and node 2\'s (sum 6) are separate; 21 XOR 6 = 19 is the best of all separate pairs.' },
    { name: 'A path: nothing is apart', raw: { n: '3', edges: '0-1, 1-2', values: '4, 4, 4' }, why: 'Every subtree contains the one below it, so no pair is separate and the answer is 0.' },
    { name: 'A star', raw: { n: '4', edges: '0-1, 0-2, 0-3', values: '1, 6, 9, 15' }, why: 'The three leaves are separate from each other: 6 XOR 9 = 15 is the best.' },
    { name: 'Edges written backwards, large values', raw: { n: '5', edges: '2-0, 0-4, 4-1, 4-3', values: '100, 99, 64, 63, 7' }, why: 'Edge directions do not matter, and the sums use the high bits: 64 XOR 169 = 233 wins.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, rand() < 0.5 ? 5 : 8);
    const label = Array.from({ length: n }, (_, i) => i);
    for (let t = n - 1; t > 0; t--) {
      const u = randInt(rand, 0, t);
      const a = label[t] ?? 0;
      label[t] = label[u] ?? 0;
      label[u] = a;
    }
    const edges: Edge[] = [];
    for (let i = 1; i < n; i++) {
      const p = randInt(rand, 0, i - 1);
      const x = label[i] ?? 0;
      const y = label[p] ?? 0;
      edges.push(rand() < 0.5 ? [x, y] : [y, x]);
    }
    for (let t = edges.length - 1; t > 0; t--) {
      const u = randInt(rand, 0, t);
      const a = edges[t] as Edge;
      edges[t] = edges[u] as Edge;
      edges[u] = a;
    }
    const hi = rand() < 0.5 ? 10 : 120;
    const values = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { n: S(n), edges: edgeText(edges), values: values.join(', ') };
  },
});
