import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Pair = [number, number];

interface In {
  readonly children: Pair[];
}

const header = solveNote(
  'returns, for every node in id order, its id, its parent, its depth and whether it is the ROOT, an INTERNAL node or a LEAF',
  'children, where children[i] holds the left and right child of node i (-1 for none)',
  'A plain function over the children table; the tree is read, never rebuilt as objects.',
  'Turning a raw parent/child table (an org chart, a file system dump) into a per-node summary.',
);

const MAX_N = 8;

function parseChildren(raw: string | undefined): Parsed<Pair[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('children', 'Type one line per node: its left and right child ids, or -1 for none. A single node is "-1 -1".');
  if (lines.length > MAX_N) return err('children', `${S(lines.length)} nodes is over the limit of ${S(MAX_N)} here, so the whole tree stays readable.`);
  const n = lines.length;
  const out: Pair[] = [];
  for (const [i, line] of lines.entries()) {
    const xs = line.split(/[\s,]+/);
    if (xs.length !== 2 || !xs.every((x) => /^-?\d+$/.test(x))) return err('children', `Line ${S(i + 1)} ("${line}") should be two whole numbers: the left and right child of node ${S(i)}.`);
    const l = Number(xs[0]);
    const r = Number(xs[1]);
    for (const c of [l, r]) {
      if (c !== -1 && (c < 0 || c >= n)) return err('children', `Node ${S(i)}: child ${S(c)} is not -1 or a node id from 0 to ${S(n - 1)}.`);
      if (c === i) return err('children', `Node ${S(i)} cannot be its own child.`);
    }
    if (l !== -1 && l === r) return err('children', `Node ${S(i)} has the same child ${S(l)} on both sides.`);
    out.push([l, r]);
  }
  const seen = new Array<number>(n).fill(0);
  for (const [l, r] of out) {
    if (l !== -1) seen[l] = (seen[l] ?? 0) + 1;
    if (r !== -1) seen[r] = (seen[r] ?? 0) + 1;
  }
  const twice = seen.findIndex((c) => c > 1);
  if (twice !== -1) return err('children', `Node ${S(twice)} is listed as a child more than once; every node has at most one parent.`);
  const roots = seen.flatMap((c, i) => (c === 0 ? [i] : []));
  if (roots.length !== 1) return err('children', roots.length === 0 ? 'Every node is someone\'s child, so there is no root: the links form a loop.' : `Nodes ${roots.join(', ')} are nobody's child; exactly one node may be the root.`);
  const reached = new Set<number>([roots[0] ?? 0]);
  const stack: number[] = [roots[0] ?? 0];
  while (stack.length > 0) {
    const u = stack.pop() ?? 0;
    for (const c of out[u] ?? []) {
      if (c !== -1 && !reached.has(c)) {
        reached.add(c);
        stack.push(c);
      }
    }
  }
  if (reached.size !== n) return err('children', 'Some nodes cannot be reached from the root: their links form a separate loop.');
  return { ok: true, input: out };
}

function describeByRecursion(children: Pair[]): string[][] {
  const n = children.length;
  let childSum = 0;
  for (const [l, r] of children) childSum += (l === -1 ? 0 : l) + (r === -1 ? 0 : r);
  const root = (n * (n - 1)) / 2 - childSum;
  const info: Array<[number, number]> = children.map((): [number, number] => [-1, 0]);
  const visit = (u: number, par: number, d: number): void => {
    info[u] = [par, d];
    for (const c of children[u] ?? []) if (c !== -1) visit(c, u, d + 1);
  };
  visit(root, -1, 0);
  return children.map(([l, r], i): string[] => {
    const [par, d] = info[i] ?? [-1, 0];
    const kind = i === root ? 'ROOT' : l === -1 && r === -1 ? 'LEAF' : 'INTERNAL';
    return [S(i), S(par), S(d), kind];
  });
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function picture(v: Vars, input: In): Viz {
  const ch = input.children;
  const isChild = new Set<number>(ch.flat().filter((c) => c !== -1));
  const root = ch.findIndex((_, i) => !isChild.has(i));
  const rows = Array.isArray(v['rows']) ? (v['rows'] as unknown[]) : [];
  const output = rows.map((r): number[] => (Array.isArray(r) ? r.slice(0, 3).map((x) => Number(x)) : []));
  let current: number | null = null;
  if (typeof v['u'] === 'number' && v['u'] >= 0 && v['u'] < ch.length) current = v['u'];
  else if (typeof v['up'] === 'number' && v['up'] >= 0) current = v['up'];
  else if (typeof v['v'] === 'number' && v['v'] < ch.length) current = v['v'];
  const queue = nums(v['queue']);
  const head = typeof v['head'] === 'number' ? v['head'] : 0;
  return {
    kind: 'tree',
    nodes: ch.map(([l, r], i) => ({ id: i, value: i, left: l === -1 ? null : l, right: r === -1 ? null : r })),
    root: root === -1 ? null : root,
    current,
    visited: rows.map((_, i) => i),
    queue: queue.slice(head),
    output,
  };
}

export const knowYourTree = problem<In, string[][]>({
  id: 'know-your-tree',
  title: 'Know Your Tree',
  source: restCredit(1461, 'Know Your Tree', [tufPage('know-your-tree', 'Know Your Tree')]),
  family: 'tree',
  catalogueIds: ['t1461'],
  fields: [{ name: 'children', label: 'Children of each node', hint: 'One line per node, node 0 first: "left right", using -1 for a missing child. Up to 8 nodes.' }],
  limits: '1–8 nodes. The original allows up to 1000 nodes; the rules are the same: each entry is -1 or a node id, no node is its own child, exactly one root, every other node is a child exactly once, and the links form one tree.',
  parse(raw): Parsed<In> {
    const c = parseChildren(raw['children']);
    if (!c.ok) return c;
    return { ok: true, input: { children: c.input } };
  },
  oracle({ children }) {
    return describeByRecursion(children);
  },
  format: (o) => o.map((r) => r.join(' ')).join(' | '),
  pic: picture,
  brute: {
    name: 'Search for each parent, then climb to the root',
    idea: 'For every node, scan the whole table to find which node lists it as a child: that is its parent. To get the depth, keep climbing from parent to parent, scanning the table again at every step, until the root is reached. Simple, but the repeated scans cost O(n) per climb step.',
    watch: ['n', 'rows', 'v', 'parent', 'depth', 'up', 'type', 'x', 'u'],
    listing: `function solve({ children }) {
  const n = children.length;
  const rows = [];
  function parentOf(x) {
    for (let u = 0; u < n; u++) {
      if (children[u][0] === x || children[u][1] === x) return u;
    }
    return -1;
  }
  for (let v = 0; v < n; v++) {
    const parent = parentOf(v);
    let depth = 0;
    let up = parent;
    while (up !== -1) {
      depth++;
      up = parentOf(up);
    }
    let type = 'LEAF';
    if (parent === -1) {
      type = 'ROOT';
    } else if (children[v][0] !== -1 || children[v][1] !== -1) {
      type = 'INTERNAL';
    }
    rows.push([String(v), String(parent), String(depth), type]);
  }
  return rows;
}`,
    notes: [
      header,
      N(2, 'Stores the number of nodes, n.', 'Node ids run from 0 to n - 1, and every loop below goes over them.', 'The table has one row per node, so its length is n.', 'Reading children.length in every loop works too, just less clearly.', 'Naming the size of the input once.'),
      N(3, 'Starts the empty answer table, rows.', 'One row per node will be added, in id order.', 'An empty array; push adds [id, parent, depth, type] rows.', 'Preallocating n rows and filling by index gives the same result.', 'Building a result table row by row.'),
      N(4, 'Enters parentOf(x), which finds the node that lists x as a child.', 'The table only says who the children are; the parent must be searched for.', 'The step shows which node x is being looked up.', 'Precomputing a parent array once is the faster approach below.', 'Inverting a relation by searching, when it is not stored.'),
      N(5, 'Tries every node u as a possible parent of x.', 'Any node could list x as its left or right child.', 'u runs from 0 to n - 1.', 'Stopping early is done by the return on the next line.', 'A linear search through a table.'),
      N(6, 'Returns u if x is its left or right child.', 'Each node has at most one parent, so the first match is the answer.', 'Compares both child slots of row u with x.', 'Checking children[u].includes(x) does the same in one call.', 'A linear search that stops at the first hit.'),
      N(8, 'Returns -1 when no node lists x: x is the root.', 'Exactly one node is nobody\'s child, and -1 is the required parent of the root.', 'Reached only after every u was tried.', 'Throwing an error would be wrong: the root is expected.', 'The "not found" result of a linear search.'),
      N(10, 'Takes each node v in id order.', 'The answer lists the nodes by increasing id, not in tree order.', 'v runs from 0 to n - 1.', 'Walking the tree from the root would need a sort afterwards.', 'Producing one result row per id.'),
      N(11, 'Finds v\'s parent with a full scan.', 'The parent is the second column of the answer and the start of the climb.', 'parentOf returns a node id, or -1 for the root.', 'Looking it up in a precomputed parent array costs O(1) instead of O(n).', 'Searching for a relation that is not stored.'),
      N(12, 'Starts the depth count at 0.', 'Depth is the number of edges from the root; the root itself has depth 0.', 'Each climb step below adds 1.', 'Computing depth from the parent\'s depth needs the parents done first.', 'Counting steps along a path.'),
      N(13, 'Starts the climb at v\'s parent, up.', 'Every step from v up to the root is one edge of its depth.', 'up holds the node reached so far; -1 means the root was passed.', 'Starting at v and counting one less at the end is equivalent.', 'Walking up a tree by parent links.'),
      N(14, 'Keeps climbing while there is a node above.', 'When up becomes -1, the root has been counted and the climb is over.', 'The condition reads up, which the loop body changes.', 'Recursion would climb the same way with more calls.', 'Following parent links to the root.'),
      N(15, 'Adds one edge to the depth.', 'up is a real node, so the path to the root has one more edge.', 'A plain increment.', 'Counting nodes instead of edges would make the root depth 1.', 'Counting the length of a path.'),
      N(16, 'Moves up one more level, scanning for up\'s parent.', 'This repeated scan is why this approach is slow: O(n) per level climbed.', 'parentOf scans the whole table again.', 'With a stored parent array this would be one lookup.', 'Climbing a tree when only child links exist.'),
      N(18, 'Starts the type as LEAF.', 'A node with no children and a parent is a leaf; the checks below change it otherwise.', 'A string default.', 'Testing for LEAF explicitly would need a third branch.', 'A default value overridden by special cases.'),
      N(19, 'Checks whether v has no parent.', 'The root is the only node without one, and it is always ROOT, even when it has no children.', 'parent is -1 only for the root.', 'Testing v against a stored root id is equivalent.', 'Recognising the root of a tree.'),
      N(20, 'Marks v as the ROOT.', 'The root takes priority over INTERNAL and LEAF.', 'Overwrites the LEAF default.', 'Leaving it LEAF for a single-node tree is the classic mistake.', 'Labelling the special top node.'),
      N(21, 'Otherwise checks whether v has at least one child.', 'A non-root node with a child is INTERNAL.', 'Either child slot not being -1 is enough.', 'Counting the children and testing > 0 does the same.', 'Classifying a node by its children.'),
      N(22, 'Marks v as INTERNAL.', 'v has a parent and at least one child.', 'Overwrites the LEAF default.', 'No other label fits a node in the middle of the tree.', 'Labelling inner nodes of a tree.'),
      N(24, 'Adds v\'s row: id, parent, depth and type, all as text.', 'The answer is a table of strings, one row per node in id order.', 'String turns each number into its decimal text.', 'Template strings would give the same text.', 'Writing one result row.'),
      N(26, 'Returns the finished table.', 'Every node has its row, in id order.', 'rows has n entries.', 'Sorting is not needed: rows were added by id.', 'The end of a per-node summary.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Each node climbs up to n levels, and each level is an O(n) scan for the parent; a path-shaped tree reaches this bound. Only the answer table grows with n.' },
  },
  optimal: {
    name: 'Store parents once, then BFS for depths',
    idea: 'One pass over the table records every child\'s parent; the node left with parent -1 is the root. A breadth-first walk from the root then gives each child the depth of its parent plus one. A last pass in id order writes the rows. Every node and child slot is touched a constant number of times.',
    watch: ['n', 'parent', 'u', 'c', 'root', 'depth', 'queue', 'head', 'rows', 'v', 'type'],
    listing: `function solve({ children }) {
  const n = children.length;
  const parent = new Array(n).fill(-1);
  for (let u = 0; u < n; u++) {
    for (const c of children[u]) {
      if (c !== -1) {
        parent[c] = u;
      }
    }
  }
  const root = parent.indexOf(-1);
  const depth = new Array(n).fill(0);
  const queue = [root];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head];
    head++;
    for (const c of children[u]) {
      if (c !== -1) {
        depth[c] = depth[u] + 1;
        queue.push(c);
      }
    }
  }
  const rows = [];
  for (let v = 0; v < n; v++) {
    let type = 'LEAF';
    if (v === root) {
      type = 'ROOT';
    } else if (children[v][0] !== -1 || children[v][1] !== -1) {
      type = 'INTERNAL';
    }
    rows.push([String(v), String(parent[v]), String(depth[v]), type]);
  }
  return rows;
}`,
    notes: [
      header,
      N(2, 'Stores the number of nodes, n.', 'Every array below has one slot per node id from 0 to n - 1.', 'The table has one row per node.', 'Reading children.length each time also works.', 'Naming the size of the input once.'),
      N(3, 'Creates parent, with -1 for every node to start.', 'Nodes that never appear as a child keep -1, which is exactly the root\'s required parent.', 'new Array(n).fill(-1) makes n slots holding -1.', 'A Map from child to parent works but an array indexed by id is simpler.', 'Inverting child links into parent links.'),
      N(4, 'Visits every node u once.', 'Each row of the table names u\'s children, so u is their parent.', 'u runs from 0 to n - 1.', 'Order does not matter: each child has exactly one parent.', 'One pass over an edge table.'),
      N(5, 'Looks at u\'s two child slots, c.', 'Both the left and the right child get u as their parent.', 'for … of walks the pair [left, right].', 'Handling left and right in two separate ifs is equivalent.', 'Walking a node\'s child slots.'),
      N(6, 'Skips empty slots.', '-1 means "no child here", so there is nobody to record.', 'A plain comparison with -1.', 'Filtering the pair first would add an array per node.', 'Ignoring the placeholder for a missing child.'),
      N(7, 'Records u as c\'s parent.', 'Now any node\'s parent is a single array lookup.', 'parent[c] = u, one array write.', 'Searching for the parent later costs O(n) per lookup.', 'Storing the inverse of a relation for O(1) lookups.'),
      N(11, 'Finds the root: the one node whose parent is still -1.', 'Exactly one node is nobody\'s child, and the walk for depths starts there.', 'indexOf returns the first index holding -1.', 'Summing all ids and subtracting all child ids also finds it.', 'Locating the root of a tree given as child links.'),
      N(12, 'Creates depth with 0 for every node.', 'The root keeps 0; every other node gets its parent\'s depth plus one.', 'new Array(n).fill(0).', 'Climbing from each node would recount the same edges many times.', 'Storing per-node distances from a source.'),
      N(13, 'Starts the queue with the root alone.', 'A node\'s depth is known once its parent\'s is; starting at the root guarantees that order.', 'A plain array used as a queue.', 'A recursive depth-first walk would also work.', 'Starting a breadth-first walk.'),
      N(14, 'Sets head, the queue position of the next node to take.', 'Reading by index avoids shift(), which moves every element.', 'head starts at 0 and only grows.', 'queue.shift() is simpler but O(n) per call.', 'A queue made from an array and a read index.'),
      N(15, 'Continues while some queued node has not been taken.', 'When head reaches the end of the queue, every node has been reached.', 'Compares head with the queue\'s current length.', 'A for loop over a growing array works the same way.', 'The main loop of a breadth-first walk.'),
      N(16, 'Takes the next node u from the queue.', 'u\'s depth is final, so its children can be given theirs.', 'Reads queue[head].', 'Popping from the end would make it depth-first, which also works here.', 'Taking the front of a queue.'),
      N(17, 'Moves head past u.', 'u is done and must not be taken again.', 'A plain increment.', 'shift() would remove it instead, at a higher cost.', 'Advancing a queue\'s read index.'),
      N(18, 'Looks at u\'s two child slots, c.', 'Each existing child is exactly one level deeper than u.', 'for … of walks the pair [left, right].', 'Two separate ifs for left and right are equivalent.', 'Expanding a node in a tree walk.'),
      N(19, 'Skips empty slots.', '-1 is not a node.', 'A plain comparison with -1.', 'Pushing -1 would break the queue.', 'Ignoring the placeholder for a missing child.'),
      N(20, 'Sets c\'s depth to u\'s depth plus one.', 'The edge u → c adds one to the distance from the root.', 'depth[u] is final because u was reached first.', 'Climbing from c to the root would recount edges.', 'Distances in a tree by parent-plus-one.'),
      N(21, 'Queues c so its own children get their depths later.', 'Every node must be taken once to pass depths further down.', 'push adds c at the back.', 'A tree has no cycles, so no visited set is needed.', 'Growing the frontier of a breadth-first walk.'),
      N(25, 'Starts the empty answer table, rows.', 'One row per node will be added, in id order.', 'An empty array of rows.', 'Filling rows inside the walk would give tree order, not id order.', 'Building a result table row by row.'),
      N(26, 'Takes each node v in id order.', 'The answer must be sorted by node id.', 'v runs from 0 to n - 1.', 'Sorting rows afterwards would cost O(n log n).', 'Producing rows in a required order.'),
      N(27, 'Starts the type as LEAF.', 'A node with a parent and no children is a leaf; the checks below change it otherwise.', 'A string default.', 'An explicit third branch for LEAF would be longer.', 'A default value overridden by special cases.'),
      N(28, 'Checks whether v is the root.', 'The root is always ROOT, even in a one-node tree with no children.', 'Compares v with the root found earlier.', 'Testing parent[v] === -1 is equivalent.', 'Recognising the root of a tree.'),
      N(29, 'Marks v as the ROOT.', 'ROOT takes priority over the other two types.', 'Overwrites the LEAF default.', 'Leaving a lone root as LEAF is the classic mistake.', 'Labelling the special top node.'),
      N(30, 'Otherwise checks whether v has at least one child.', 'A non-root node with a child is INTERNAL.', 'Either slot not being -1 is enough.', 'Counting children and testing > 0 also works.', 'Classifying a node by its children.'),
      N(31, 'Marks v as INTERNAL.', 'v has a parent and at least one child.', 'Overwrites the LEAF default.', 'No other label fits a middle node.', 'Labelling inner nodes of a tree.'),
      N(33, 'Adds v\'s row: id, parent, depth and type, as text.', 'The answer is a table of strings in id order.', 'parent[v] and depth[v] are single lookups now.', 'Template strings would give the same text.', 'Writing one result row.'),
      N(35, 'Returns the finished table.', 'Every node has its row, in id order.', 'rows has n entries.', 'No sort is needed: rows were added by id.', 'The end of a per-node summary.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node\'s two child slots are read once to store parents and once in the breadth-first walk; the parent, depth and queue arrays each hold n entries.' },
  },
  teaching: {
    statement: 'A binary tree has n nodes with ids 0 to n - 1. You are given a table children where children[i] = [left, right] lists node i\'s children, with -1 meaning no child. Exactly one node is nobody\'s child: the root. For every node, in increasing id order, report four strings: its id, its parent\'s id (-1 for the root), its depth (edges from the root, so the root is 0) and its type: ROOT for the root, INTERNAL for any other node with a child, LEAF for any other node with no child.',
    inputFormat: 'children: one line per node, node 0 first, each "left right" with -1 for a missing child.',
    outputFormat: 'One row per node in id order, "id parent depth type"; the playground separates the rows with " | ".',
    intuition: 'The table points downwards, but the questions point upwards (parent, distance to the root). Flip the links once into a parent array; then the root is the node with no parent, and depths spread down from it level by level.',
    bruteForce: 'For each node, scan the table for its parent, then climb to the root, scanning again at every level. O(n³) for a long chain.',
    optimal: 'One pass to store parents, one breadth-first walk from the root for depths, one pass in id order for the rows: O(n) time and memory.',
    edgeCases: ['A single node "-1 -1": it is the ROOT (not a LEAF), with parent -1 and depth 0.', 'The root is not node 0: rows are still listed by id, so the root\'s row can be anywhere.', 'A node with only a right child is still INTERNAL.', 'A chain where every node has one child: depths run up to n - 1.'],
    mistakes: ['Calling a lone root LEAF because it has no children; ROOT always wins.', 'Assuming node 0 is the root.', 'Listing the rows in BFS or DFS order instead of id order.', 'Counting depth in nodes (root = 1) instead of edges (root = 0).'],
    hints: ['Which node never appears anywhere in the children table?', 'If you knew every node\'s parent, how would you get its depth without climbing all the way up each time?'],
    interview: 'Clarify the type rules (a single-node tree is ROOT) and the output order. Then: build the parent array in one pass, find the root, BFS or DFS for depths, emit rows by id. O(n) time and space. Mention that recursion on a 1000-node chain is fine, but an iterative walk avoids deep stacks.',
  },
  examples: [
    { name: 'Root in the middle of the ids', raw: { children: '-1 -1\n4 -1\n-1 -1\n1 5\n0 2\n-1 -1' }, why: 'Node 3 is the root; node 1 has only a left child (INTERNAL), and the rows still come out in id order 0 to 5.' },
    { name: 'A single node', raw: { children: '-1 -1' }, why: 'The smallest tree: its only node is ROOT with parent -1 and depth 0, not a LEAF.' },
    { name: 'A chain', raw: { children: '-1 1\n2 -1\n-1 3\n-1 -1' }, why: 'Each node has one child, so depths go 0, 1, 2, 3 and the brute force climbs the longest way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const ids = Array.from({ length: n }, (_, i): number => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = ids[i] ?? 0;
      ids[i] = ids[j] ?? 0;
      ids[j] = t;
    }
    const table: Pair[] = Array.from({ length: n }, (): Pair => [-1, -1]);
    for (let k = 1; k < n; k++) {
      const free: Array<[number, number]> = [];
      for (let p = 0; p < k; p++) {
        const id = ids[p] ?? 0;
        const row = table[id] ?? [-1, -1];
        if (row[0] === -1) free.push([id, 0]);
        if (row[1] === -1) free.push([id, 1]);
      }
      const pick = rand() < 0.5 ? free[free.length - 1] : free[randInt(rand, 0, free.length - 1)];
      const [pid, side] = pick ?? [ids[0] ?? 0, 0];
      const row = table[pid] ?? [-1, -1];
      row[side] = ids[k] ?? 0;
    }
    return { children: table.map(([l, r]) => `${S(l)} ${S(r)}`).join('\n') };
  },
});
