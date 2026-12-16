import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly edges: number[][];
  readonly queries: number[][];
}

const MAX_N = 8;
const MAX_Q = 6;

const header = solveNote(
  'returns, for each query (x, y), how many ways the two apples dropped at x and y can end up on leaves',
  'edges (each [u, v], one undirected tree edge, nodes 1 to n) and queries (each [x, y])',
  'A plain function over arrays; nodes are numbered from 1, so slot 0 of each array is unused.',
  'Counting outcomes in a hierarchy: how many end points sit under a given folder, manager or region.',
);

/** Lines of "p q" with both numbers in 1..n. */
function pairs(raw: string | undefined, field: string, n: number, max: number, what: string): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, `Enter at least one line of two ${what}.`);
  if (lines.length > max) return err(field, `${S(lines.length)} lines is over the limit of ${S(max)}.`);
  const out: number[][] = [];
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/);
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return err(field, `Line ${S(k + 1)} ("${line}") should be two whole numbers.`);
    const [p, q] = parts.map(Number) as [number, number];
    if (p < 1 || p > n || q < 1 || q > n) return err(field, `Line ${S(k + 1)}: nodes are numbered 1 to ${S(n)}.`);
    out.push([p, q]);
  }
  return { ok: true, input: out };
}

const arr = (x: unknown): unknown[] => (Array.isArray(x) ? (x as unknown[]) : []);

/** One row per node: its parent and, once known, the number of leaves below it. */
function table(v: Readonly<Record<string, unknown>>, input: In) {
  const n = input.edges.length + 1;
  const parent = arr(v['parent']);
  const cnt = arr(v['cnt']);
  const order = arr(v['order']);
  const cur = [v['v'], v['w'], v['c']].find((x) => typeof x === 'number');
  const marks = [v['qx'], v['qy']];
  const rows = Array.from({ length: n }, (_, k): string[] => {
    const id = k + 1;
    const p = parent[id];
    const pos = order.indexOf(id);
    return [typeof p === 'number' && p > 0 ? S(p) : id === 1 ? 'root' : '', pos < 0 ? '' : S(pos + 1), typeof cnt[id] === 'number' ? S(cnt[id]) : ''];
  });
  const tones = rows.map((_, k): Array<'plain' | 'on' | 'done'> => {
    const id = k + 1;
    const tone = id === cur ? 'on' : marks.includes(id) ? 'done' : 'plain';
    return [tone, tone, tone];
  });
  return gridViz(rows, {
    rowLabels: rows.map((_, k) => `node ${S(k + 1)}`),
    colLabels: ['parent', 'BFS turn', 'leaves below'],
    tones,
    current: typeof cur === 'number' && cur >= 1 && cur <= n ? [cur - 1, 0] : null,
    depsLabel: 'the node being handled is highlighted; query nodes are shaded',
  });
}

export const appleTree = problem<In, number[]>({
  id: 'apple-tree',
  title: 'Apple Tree',
  source: restCredit(1193, 'Apple Tree', [tufPage('apple-tree', 'Apple Tree')]),
  family: 'tree',
  catalogueIds: ['t1193'],
  fields: [
    { name: 'edges', label: 'Edges', hint: `One "u v" per line, nodes 1 to n where n = lines + 1 (2 to ${S(MAX_N)} nodes). Together they must form one tree; node 1 is the root.` },
    { name: 'queries', label: 'Queries', hint: `1 to ${S(MAX_Q)} lines of "x y": the two nodes where the apples start.` },
  ],
  limits: `2–${S(MAX_N)} nodes (1 to ${S(MAX_N - 1)} edges) forming one tree rooted at 1, and 1–${S(MAX_Q)} queries. (The original allows about 200,000 of each.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['edges'] ?? '').split('\n').filter((l) => l.trim().length > 0).length;
    if (lines === 0) return err('edges', 'Enter at least one edge; the tree has at least two nodes.');
    if (lines > MAX_N - 1) return err('edges', `${S(lines)} edges is over the limit of ${S(MAX_N - 1)}.`);
    const n = lines + 1;
    const e = pairs(raw['edges'], 'edges', n, MAX_N - 1, 'node numbers');
    if (!e.ok) return e;
    const root = Array.from({ length: n + 1 }, (_, k): number => k);
    const find = (x: number): number => {
      let r = x;
      while (root[r] !== r) r = root[r] ?? r;
      return r;
    };
    for (const [k, [u, v]] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(k + 1)}: an edge must join two different nodes.`);
      const ru = find(u ?? 0);
      const rv = find(v ?? 0);
      if (ru === rv) return err('edges', `Line ${S(k + 1)}: this edge closes a cycle (or repeats an edge), so the input is not a tree.`);
      root[ru] = rv;
    }
    const q = pairs(raw['queries'], 'queries', n, MAX_Q, 'node numbers');
    if (!q.ok) return q;
    return { ok: true, input: { edges: e.input, queries: q.input } };
  },
  oracle({ edges, queries }) {
    const nb = new Map<number, number[]>();
    for (const [u, v] of edges) {
      nb.set(u ?? 0, [...(nb.get(u ?? 0) ?? []), v ?? 0]);
      nb.set(v ?? 0, [...(nb.get(v ?? 0) ?? []), u ?? 0]);
    }
    const leaves = new Map<number, number>();
    const go = (x: number, up: number): number => {
      const kids = (nb.get(x) ?? []).filter((y) => y !== up);
      const total = kids.length === 0 ? 1 : kids.reduce((s, y): number => s + go(y, x), 0);
      leaves.set(x, total);
      return total;
    };
    go(1, 0);
    return queries.map(([x, y]): number => (leaves.get(x ?? 0) ?? 0) * (leaves.get(y ?? 0) ?? 0));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: table,
  brute: {
    name: 'For each query, walk up from every leaf',
    idea: 'Root the tree at 1 with a breadth-first pass that records each node\'s parent. Then, for every query, look at every leaf and climb from it to the root, counting it for x if the climb passes x and for y if it passes y. The answer is the two counts multiplied. Each query redoes the climbs, so the work is about n × depth per query.',
    watch: ['n', 'adj', 'parent', 'order', 'ans', 'qx', 'qy', 'lx', 'ly', 'v', 'w'],
    listing: `function solve({ edges, queries }) {
  const n = edges.length + 1;
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const parent = new Array(n + 1).fill(0);
  const order = [1];
  for (let k = 0; k < order.length; k++) {
    for (const c of adj[order[k]]) {
      if (c !== parent[order[k]]) {
        parent[c] = order[k];
        order.push(c);
      }
    }
  }
  const ans = [];
  for (const [qx, qy] of queries) {
    let lx = 0;
    let ly = 0;
    for (let v = 2; v <= n; v++) {
      if (adj[v].length === 1) {
        for (let w = v; w !== 0; w = parent[w]) {
          if (w === qx) {
            lx++;
          }
          if (w === qy) {
            ly++;
          }
        }
      }
    }
    ans.push(lx * ly);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Works out the number of nodes, n.', 'A tree with n nodes has exactly n - 1 edges.', 'One more than the number of edges.', 'Taking the largest label seen also works for a valid tree.', 'Sizing arrays for a tree given as an edge list.'),
      N(3, 'Makes an empty neighbour list for every node 1..n.', 'The edges arrive unordered; lists let each node see its neighbours.', 'Array.from builds n + 1 separate arrays (slot 0 stays unused).', 'fill([]) would share one array between all nodes, a classic bug.', 'Building an adjacency list.'),
      N(4, 'Reads each edge as its two ends a and b.', 'Every edge must be stored in both directions.', 'for...of with array destructuring.', 'An index loop with edges[i][0] reads worse.', 'Filling an adjacency list.'),
      N(5, 'Adds b to the neighbours of a.', 'The edge is undirected, so a can reach b.', 'push onto a\'s list.', 'A Map of Sets would also block repeated edges.', 'Filling an adjacency list.'),
      N(6, 'Adds a to the neighbours of b.', 'The same edge, seen from the other end.', 'push onto b\'s list.', 'Skipping this would make the tree one-directional and lose nodes.', 'Filling an adjacency list.'),
      N(8, 'Makes the parent table, all 0 for now.', 'Rooting the tree means knowing which neighbour is the parent; 0 means "none".', 'new Array filled with 0; node 1, the root, keeps 0.', 'A Map would work too; an array is simpler with labels 1..n.', 'Rooting an undirected tree.'),
      N(9, 'Starts the breadth-first order with the root, 1.', 'The tree hangs from node 1, so the walk starts there.', 'A growing array that doubles as the queue.', 'A recursive depth-first walk also finds parents.', 'Starting a breadth-first walk.'),
      N(10, 'Visits the nodes in the order they were discovered.', 'Each node is handled after its parent, so its parent is already known.', 'k indexes order, which grows while the loop runs.', 'A separate queue with shift() does the same at higher cost.', 'An array used as a breadth-first queue.'),
      N(11, 'Looks at each neighbour c of the current node.', 'Every neighbour except the parent is a child.', 'Reads the adjacency list of order[k].', 'Scanning all edges each time would cost O(n) per node.', 'Expanding a node in a tree walk.'),
      N(12, 'Skips the neighbour that is the current node\'s parent.', 'Going back up would revisit a node already placed.', 'Compares c with parent[order[k]].', 'A separate visited array also works for general graphs.', 'Avoiding the edge back to the parent.'),
      N(13, 'Records the current node as c\'s parent.', 'Later climbs from leaves follow these links to the root.', 'parent[c] = order[k].', 'Storing depth too would allow other questions.', 'Storing parent pointers.'),
      N(14, 'Adds c to the walk order.', 'Its own children will be found when its turn comes.', 'push onto order, so the loop reaches it later.', 'Handling c right away would be depth-first.', 'Enqueuing a child in a breadth-first walk.'),
      N(18, 'Starts the empty answer list.', 'One answer is added per query, in order.', 'An empty array, filled one push per query.', 'queries.map would build it too, with the loop inside a callback.', 'Collecting per-query results.'),
      N(19, 'Takes the next query, the two start nodes qx and qy.', 'Each query is answered independently here.', 'for...of with destructuring of the pair.', 'Indexing queries[i][0] reads worse.', 'Answering queries one at a time.'),
      N(20, 'Resets lx, the leaves an apple from qx can reach.', 'Each query counts from zero.', 'A fresh counter per query.', 'Precomputing it once per node is the optimal idea.', 'Counting from scratch per query.'),
      N(21, 'Resets ly, the leaves an apple from qy can reach.', 'The two starts are counted separately.', 'A fresh counter per query.', 'When qx equals qy, one count squared is enough.', 'Counting from scratch per query.'),
      N(22, 'Goes through every node except the root as a possible leaf.', 'The root always has a child (n is at least 2), so it is never a leaf.', 'v runs from 2 to n.', 'Starting at 1 would need a special rule for the root.', 'Scanning candidates for a property.'),
      N(23, 'Checks whether v is a leaf.', 'A non-root node with one neighbour has only its parent, so no children.', 'adj[v].length === 1.', 'Counting children via the parent table works too.', 'Spotting leaves in a rooted tree.'),
      N(24, 'Climbs from the leaf v up to the root, one parent at a time.', 'An apple from a node can reach exactly the leaves whose climb passes that node.', 'w starts at v and follows parent until 0, above the root.', 'Marking a subtree from qx downward is the mirror idea.', 'Walking ancestor links.'),
      N(25, 'Checks whether the climb passes qx.', 'Then qx is an ancestor of the leaf (or the leaf itself), so the apple from qx can land there.', 'A single comparison.', 'Comparing depths first could skip some steps.', 'Testing ancestry by climbing.'),
      N(26, 'Counts this leaf for qx.', 'It is one more landing place for the first apple.', 'lx grows by one.', 'Collecting the leaves in a list would show which ones.', 'Tallying matches.'),
      N(28, 'Checks whether the climb passes qy.', 'The second apple can land on the leaf in the same case.', 'A separate if, since qx and qy may be the same node.', 'else if would miss the case qx = qy.', 'Testing ancestry by climbing.'),
      N(29, 'Counts this leaf for qy.', 'It is one more landing place for the second apple.', 'ly grows by one.', 'Collecting the leaves in a list would show which ones.', 'Tallying matches.'),
      N(34, 'Stores the number of landing pairs, lx × ly.', 'The two apples fall independently, so every leaf for one pairs with every leaf for the other.', 'push the product onto ans.', 'BigInt is needed for the real limits in some languages; here the numbers are small.', 'Counting pairs with the product rule.'),
      N(36, 'Returns the answers in query order.', 'Every query has been handled.', 'ans holds one number per query.', 'Returning a Map keyed by query would lose duplicates.', 'Returning per-query results.'),
    ],
    complexity: { time: 'O(q · n · h)', space: 'O(n)', reason: 'Each of q queries climbs from up to n leaves, each climb up to the height h; the adjacency lists and parent table take O(n).' },
  },
  optimal: {
    name: 'Count leaves under every node once, then multiply',
    idea: 'Root the tree with a breadth-first pass. Process the nodes in reverse of that order, so every child comes before its parent: a node with nothing counted below it is a leaf and gets 1, and every node adds its count to its parent. Each query is then one multiplication.',
    watch: ['n', 'adj', 'parent', 'order', 'k', 'c', 'cnt', 'v', 'ans', 'qx', 'qy'],
    listing: `function solve({ edges, queries }) {
  const n = edges.length + 1;
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const parent = new Array(n + 1).fill(0);
  const order = [1];
  for (let k = 0; k < order.length; k++) {
    for (const c of adj[order[k]]) {
      if (c !== parent[order[k]]) {
        parent[c] = order[k];
        order.push(c);
      }
    }
  }
  const cnt = new Array(n + 1).fill(0);
  for (let k = order.length - 1; k > 0; k--) {
    const v = order[k];
    if (cnt[v] === 0) {
      cnt[v] = 1;
    }
    cnt[parent[v]] += cnt[v];
  }
  const ans = [];
  for (const [qx, qy] of queries) {
    ans.push(cnt[qx] * cnt[qy]);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Works out the number of nodes, n.', 'A tree with n nodes has exactly n - 1 edges.', 'One more than the number of edges.', 'Taking the largest label seen also works for a valid tree.', 'Sizing arrays for a tree given as an edge list.'),
      N(3, 'Makes an empty neighbour list for every node 1..n.', 'Each node needs to see its neighbours to find its children.', 'Array.from builds n + 1 separate arrays (slot 0 stays unused).', 'fill([]) would share one array between all nodes, a classic bug.', 'Building an adjacency list.'),
      N(4, 'Reads each edge as its two ends a and b.', 'Every edge must be stored in both directions.', 'for...of with array destructuring.', 'An index loop with edges[i][0] reads worse.', 'Filling an adjacency list.'),
      N(5, 'Adds b to the neighbours of a.', 'The edge is undirected, so a can reach b.', 'push onto a\'s list.', 'A Map of Sets would also block repeated edges.', 'Filling an adjacency list.'),
      N(6, 'Adds a to the neighbours of b.', 'The same edge, seen from the other end.', 'push onto b\'s list.', 'Skipping this would make the tree one-directional and lose nodes.', 'Filling an adjacency list.'),
      N(8, 'Makes the parent table, all 0 for now.', 'Children must add their counts to their parents later.', 'new Array filled with 0; the root keeps 0, a dummy slot.', 'A Map would work too; an array is simpler with labels 1..n.', 'Rooting an undirected tree.'),
      N(9, 'Starts the breadth-first order with the root, 1.', 'The order is reused backwards to visit children before parents.', 'A growing array that doubles as the queue.', 'A recursive depth-first walk gives a post-order directly but can overflow the stack on deep trees.', 'Starting a breadth-first walk.'),
      N(10, 'Visits the nodes in the order they were discovered.', 'Each node is reached after its parent, so its parent is known.', 'k indexes order, which grows while the loop runs.', 'A separate queue with shift() does the same at higher cost.', 'An array used as a breadth-first queue.'),
      N(11, 'Looks at each neighbour c of the current node.', 'Every neighbour except the parent is a child.', 'Reads the adjacency list of order[k].', 'Scanning all edges each time would cost O(n) per node.', 'Expanding a node in a tree walk.'),
      N(12, 'Skips the neighbour that is the current node\'s parent.', 'Going back up would revisit a node already placed.', 'Compares c with parent[order[k]].', 'A separate visited array also works for general graphs.', 'Avoiding the edge back to the parent.'),
      N(13, 'Records the current node as c\'s parent.', 'The counting pass sends each count up this link.', 'parent[c] = order[k].', 'Storing children lists instead would also work.', 'Storing parent pointers.'),
      N(14, 'Adds c to the walk order.', 'Every node appears after its parent in order.', 'push onto order, so the loop reaches it later.', 'Handling c right away would be depth-first.', 'Enqueuing a child in a breadth-first walk.'),
      N(18, 'Makes cnt, the number of leaves below each node, all 0.', 'Counts are built bottom-up from the leaves.', 'new Array filled with 0; slot 0 collects the root\'s total harmlessly.', 'A recursive count would fill the same table.', 'A table for a bottom-up tree DP.'),
      N(19, 'Walks the order backwards, skipping the root at position 0.', 'In reverse breadth-first order every child is handled before its parent.', 'k runs from the last position down to 1.', 'Including k = 0 would add the root\'s count to the dummy slot 0, which is harmless but pointless.', 'Processing a tree bottom-up without recursion.'),
      N(20, 'Takes the node v at this position.', 'v\'s children, if any, have already added their counts to cnt[v].', 'Reads order[k], the node at this position.', 'Using order[k] directly in every line is harder to read.', 'Naming the current node.'),
      N(21, 'Checks whether nothing has been counted under v.', 'Only a leaf has no child to add to it, since every leaf adds at least 1.', 'cnt[v] === 0 means no child has reported yet.', 'Testing adj[v].length === 1 also identifies leaves (v is not the root).', 'Spotting leaves during a bottom-up pass.'),
      N(22, 'Gives the leaf v a count of 1.', 'An apple dropped on a leaf stays there: one landing place.', 'cnt[v] = 1 marks one landing place.', 'Initialising every leaf before the loop does the same.', 'The base case of a subtree count.'),
      N(24, 'Adds v\'s count to its parent.', 'Every leaf under v is also under v\'s parent.', 'cnt[parent[v]] += cnt[v] passes the total up.', 'Summing children when the parent is reached needs children lists.', 'Pushing a subtree total up to its parent.'),
      N(26, 'Starts the empty answer list.', 'One answer is added per query, in order.', 'An empty array, filled one push per query.', 'queries.map would build it too, with the loop inside a callback.', 'Collecting per-query results.'),
      N(27, 'Takes the next query, the two start nodes qx and qy.', 'Every query now needs only two table lookups.', 'for...of with destructuring of the pair.', 'Indexing queries[i][0] reads worse.', 'Answering queries from a precomputed table.'),
      N(28, 'Stores cnt[qx] × cnt[qy], the landing pairs.', 'The two apples fall independently, so the choices multiply.', 'Two lookups and one multiplication, pushed onto ans.', 'With the real limits the product needs 64-bit integers in typed languages.', 'Counting pairs with the product rule.'),
      N(30, 'Returns the answers in query order.', 'Every query has been handled.', 'ans holds one number per query.', 'Returning a Map keyed by query would lose duplicates.', 'Returning per-query results.'),
    ],
    complexity: { time: 'O(n + q)', space: 'O(n)', reason: 'The rooting walk and the backward counting pass each touch every node and edge once; each query is O(1). The lists and tables take O(n).' },
  },
  teaching: {
    statement: 'A tree has n nodes numbered 1 to n and hangs from node 1. An apple placed on a node rolls down to one of its children, again and again, until it rests on a leaf (a node with no children); any downward route is possible. For each query (x, y), one apple starts at x and another at y. Count the possible pairs (where the first apple ends, where the second apple ends).',
    inputFormat: 'edges: n - 1 lines "u v" forming one tree on nodes 1..n. queries: lines "x y".',
    outputFormat: 'A list with one number per query: the count of possible ending pairs.',
    intuition: 'An apple from x can rest on exactly the leaves inside x\'s subtree, and the two apples do not affect each other. So each answer is (leaves under x) × (leaves under y), and the leaves under every node can be counted once, bottom-up.',
    bruteForce: 'For every query, climb from every leaf to the root and count how many climbs pass x and how many pass y: O(q · n · h).',
    optimal: 'Root the tree with a breadth-first pass, count leaves under each node in reverse order, then answer each query with one multiplication: O(n + q).',
    edgeCases: ['Two nodes (one edge): node 2 is the only leaf, so every answer is 1.', 'x = y: the answer is the count squared, since both apples may land on the same leaf.', 'A query on a leaf: that apple has only one place to rest.', 'A query on the root: its count is all the leaves of the tree.'],
    mistakes: ['Treating node 1 as a leaf when it has a single neighbour; it is the root, so that neighbour is its child.', 'Recounting the subtree for every query, which is too slow at the real limits.', 'Using 32-bit integers for the product, which overflows at the real limits.'],
    hints: ['Where can an apple dropped at x possibly end up?', 'Does where the first apple lands change where the second one can land?'],
    interview: 'Clarify that the tree is rooted at 1 and that both apples may share a leaf. Give the per-query subtree count first, then the one-pass subtree leaf count; mention an iterative order instead of recursion because the real tree can be 200,000 deep.',
  },
  examples: [
    { name: 'Branching tree', raw: { edges: '1 2\n1 3\n3 4\n3 5\n3 6\n2 7', queries: '1 3\n3 3\n7 4\n2 1' }, why: 'Leaves are 4, 5, 6 and 7; node 3 holds three of them and the root holds all four.' },
    { name: 'Two nodes', raw: { edges: '2 1', queries: '1 2' }, why: 'The smallest tree: node 2 is the only leaf, so both apples must land there: 1.' },
    { name: 'A path', raw: { edges: '1 2\n2 3\n3 4', queries: '1 4\n2 2' }, why: 'A chain has one leaf, so every answer is 1 even though the apples start far apart.' },
    { name: 'Star with labels out of order', raw: { edges: '3 1\n1 5\n4 1\n2 1', queries: '1 1\n5 3\n1 4' }, why: 'The root has four leaf children, and edges list the root second sometimes; 4 × 4 = 16 for the root twice.' },
  ],
  generate(rand) {
    const n = rand() < 0.5 ? randInt(rand, 2, 5) : randInt(rand, 2, MAX_N);
    const labels = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 1; k--) {
      const j = randInt(rand, 1, k);
      const t = labels[k] ?? 0;
      labels[k] = labels[j] ?? 0;
      labels[j] = t;
    }
    const lines: string[] = [];
    for (let k = 1; k < n; k++) {
      const p = labels[randInt(rand, 0, k - 1)] ?? 1;
      const c = labels[k] ?? 1;
      lines.push(rand() < 0.5 ? `${S(p)} ${S(c)}` : `${S(c)} ${S(p)}`);
    }
    const q = rand() < 0.7 ? randInt(rand, 1, 2) : randInt(rand, 1, MAX_Q);
    const queries = Array.from({ length: q }, (): string => `${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))}`);
    return { edges: lines.join('\n'), queries: queries.join('\n') };
  },
});
