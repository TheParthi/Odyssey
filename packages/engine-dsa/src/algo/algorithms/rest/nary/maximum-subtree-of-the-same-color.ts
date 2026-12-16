import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly colors: number[];
  readonly edges: Array<[number, number]>;
}

const MAX_N = 8;
const MAX_COLOR = 9;

const header = solveNote(
  'returns the size of the largest subtree (a node and everything below it, rooted at node 0) whose nodes all share one colour',
  'colors (colour of each node) and edges (each [a, b], an undirected link)',
  'A plain function; the tree is held as an adjacency list built inside it.',
  'Finding the biggest uniform branch of a hierarchy: a department where everyone has the same role, a folder of one file type.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.colors.length;
  const parent = Array.isArray(v['parent']) ? (v['parent'] as unknown[]) : [];
  const size = Array.isArray(v['size']) ? (v['size'] as unknown[]) : null;
  const order = Array.isArray(v['order']) ? (v['order'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const tree = parent.flatMap((p, y) => (typeof p === 'number' && p >= 0 ? [[p, y] as const] : []));
  const x = num(v['x']);
  const y = num(v['y']);
  const facts = [`best = ${S(v['best'] ?? 0)}`];
  if (Array.isArray(v['stack'])) facts.push(`stack = [${(v['stack'] as unknown[]).join(', ')}]`);
  if (typeof v['count'] === 'number') facts.push(`count = ${S(v['count'])}`);
  if (typeof v['ok'] === 'boolean') facts.push(`one colour so far = ${v['ok'] ? 'yes' : 'no'}`);
  if (Array.isArray(v['same'])) facts.push(`one colour: ${(v['same'] as unknown[]).map((s, k) => `${S(k)}:${s === true ? 'yes' : 'no'}`).join(' ')}`);
  const linked = x !== null && y !== null && input.edges.some(([a, b]) => (a === x && b === y) || (a === y && b === x));
  return {
    kind: 'graph',
    n,
    edges: input.edges.map(([a, b]) => ({ u: a, v: b, w: 1 })),
    directed: false,
    current: x ?? num(v['v']),
    settled: order,
    frontier: facts,
    frontierLabel: size === null ? 'numbers on nodes: colour' : 'numbers on nodes: subtree size counted so far',
    dist: Array.from({ length: n }, (_, k) => (size === null ? (input.colors[k] ?? null) : num(size[k]))),
    edge: linked && x !== null && y !== null ? [x, y] : null,
    treeEdges: tree,
  };
}

const rooting = [
  N(2, 'Counts the nodes: one colour per node.', 'Every later array is sized by the number of nodes.', 'The colours list has exactly one entry per node.', 'Counting edges + 1 gives the same number for a tree.', 'Sizing per-node tables before a tree walk.'),
  N(3, 'Makes an empty neighbour list for every node.', 'Edges come as loose pairs; walking needs each node\'s neighbours at hand.', 'Array.from builds n separate empty arrays.', 'new Array(n).fill([]) would share one array between all nodes, a classic bug.', 'Turning an edge list into an adjacency list.'),
  N(4, 'Declares a, the first end of the edge being read.', 'Declaring it once outside the loop keeps it visible in every step.', 'It starts at 0 and is overwritten by each edge.', 'A const inside the loop header would vanish between passes.', 'Loop variables that the trace shows throughout.'),
  N(5, 'Declares b, the second end of the edge being read.', 'Paired with a: together they name one link of the tree.', 'Also overwritten by each edge in turn.', 'Reading edges[i][1] each time works but is noisier.', 'Destructuring pairs in a loop.'),
  N(6, 'Reads the edges one at a time into a and b.', 'Each link must be recorded at both of its ends.', 'for...of with array destructuring assigns the pair\'s two numbers.', 'An index loop over edges does the same with more brackets.', 'Building any undirected graph from an edge list.'),
  N(7, 'Records b as a neighbour of a.', 'The edge has no direction in the input, so a can reach b.', 'push appends b to a\'s list.', 'A matrix would waste space on a sparse tree.', 'Adding one direction of an undirected edge.'),
  N(8, 'Records a as a neighbour of b.', 'The same link seen from the other end.', 'push appends a to b\'s list.', 'Skipping this would make the tree one-way and lose subtrees.', 'Adding the other direction of an undirected edge.'),
  N(10, 'Starts every parent as -1, unknown.', 'Rooting at 0 means each node needs to know which neighbour is above it.', 'fill(-1) marks "no parent yet"; node 0 keeps -1 for good.', 'A visited set would also work, but parents are needed later anyway.', 'Rooting an undirected tree.'),
  N(11, 'Starts the visiting order with the root, node 0.', 'The problem roots the tree at node 0.', 'A one-element array used as a queue.', 'A recursive walk would also root it, but deep trees risk stack overflow.', 'Breadth-first search from a root.'),
  N(12, 'Sets h, the queue\'s read position, to 0.', 'Reading by index avoids shift(), which moves every element.', 'h moves forward as nodes are taken.', 'order.shift() is simpler to read but slower.', 'An array used as a queue with a head pointer.'),
  N(13, 'Declares x, the node being looked at.', 'Declared once so the trace can show it in every step.', 'Reused by the rooting walk and by the passes that follow it.', 'A fresh const per pass would hide it between passes.', 'Loop variables declared up front.'),
  N(14, 'Declares y, a neighbour of x.', 'Same reason: it stays visible to the trace.', 'Reused by every neighbour loop below.', 'A const in the for header would be out of scope between loops.', 'Loop variables declared up front.'),
  N(15, 'Keeps going while the queue still has unread nodes.', 'Every node is reached exactly once from the root.', 'h < order.length means nodes are still waiting.', 'Checking order.length > 0 would need shift() to shrink it.', 'The main loop of a breadth-first search.'),
  N(16, 'Takes the next node from the queue.', 'Its neighbours are about to be given their parent.', 'Reads the entry at position h of order.', 'shift() would also return it but costs more.', 'Dequeuing in a breadth-first search.'),
  N(17, 'Moves the read position past x.', 'x has been taken and must not be read again.', 'h grows by one, to the next waiting node.', 'Forgetting this loops forever on the same node.', 'Advancing a queue head.'),
  N(18, 'Looks at each neighbour y of x.', 'Every neighbour is either x\'s parent or one of its children.', 'for...of over x\'s neighbour list.', 'An index loop would work the same.', 'Expanding a node in a graph search.'),
  N(19, 'Checks that y is not the node above x.', 'In a tree the only already-seen neighbour is the parent; everything else is a child.', 'Compares y with parent[x].', 'A visited array would also work, but this needs no extra memory.', 'Walking a tree without a visited set.'),
  N(20, 'Records x as the parent of y.', 'This fixes the direction of the link: y hangs below x.', 'parent[y] = x, stored by node number.', 'Storing children lists instead would also root the tree.', 'Rooting a tree during BFS.'),
  N(21, 'Queues y so its own children are found later.', 'Every node must be rooted, not just the root\'s neighbours.', 'push adds y to the back of the order.', 'A stack would also reach everyone; a queue gives level order.', 'Enqueuing in a breadth-first search.'),
];

function randomTree(rand: () => number, n: number): Array<[number, number]> {
  const label = Array.from({ length: n }, (_, k) => k);
  for (let k = n - 1; k > 0; k--) {
    const j = randInt(rand, 0, k);
    [label[k], label[j]] = [label[j] as number, label[k] as number];
  }
  const out: Array<[number, number]> = [];
  for (let k = 1; k < n; k++) {
    const p = randInt(rand, 0, k - 1);
    const a = label[p] as number;
    const b = label[k] as number;
    out.push(rand() < 0.5 ? [a, b] : [b, a]);
  }
  return out;
}

export const maximumSubtreeOfTheSameColor = problem<In, number>({
  id: 'maximum-subtree-of-the-same-color',
  title: 'Maximum Subtree of the Same Color',
  source: restCredit(539, 'Maximum Subtree of the Same Color', [
    tufPage('maximum-subtree-of-the-same-color', 'Maximum Subtree of the Same Color'),
    doocs(3004, 'Maximum Subtree of the Same Color'),
    leetcode('maximum-subtree-of-the-same-color', 3004, 'Maximum Subtree of the Same Color'),
  ]),
  family: 'tree',
  catalogueIds: ['t0539'],
  fields: [
    { name: 'colors', label: 'Colours', hint: `One whole number from 1 to ${S(MAX_COLOR)} per node, separated by commas. 1 to ${S(MAX_N)} nodes, numbered 0 upward.` },
    { name: 'edges', label: 'Edges', hint: 'One link per line: "a b" (node numbers). Exactly n - 1 links forming one tree. Leave empty for a single node.', multiline: true },
  ],
  limits: `1–${S(MAX_N)} nodes, colours 1–${S(MAX_COLOR)}; the tree is rooted at node 0. (The original allows 100,000 nodes and colours up to 100,000; eight nodes keep the one-subtree-at-a-time brute force readable.)`,
  parse(raw): Parsed<In> {
    const c = intList(raw['colors'], 'colors', { min: 1, max: MAX_N, lo: 1, hi: MAX_COLOR });
    if (!c.ok) return c;
    const n = c.input.length;
    const e = edgeList(raw['edges'], 'edges', n, { weighted: false, maxEdges: MAX_N - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n - 1) return err('edges', `${S(n)} nodes need exactly ${S(n - 1)} links to form a tree; ${S(e.input.length)} were given.`);
    const group = Array.from({ length: n }, (_, k) => k);
    const find = (k: number): number => (group[k] === k ? k : find(group[k] as number));
    for (const [i, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Line ${S(i + 1)} links node ${S(u)} to itself.`);
      const a = find(u);
      const b = find(v);
      if (a === b) return err('edges', `Line ${S(i + 1)} closes a loop (or repeats a link); a tree has none.`);
      group[a] = b;
    }
    return { ok: true, input: { colors: c.input, edges: e.input.map(({ u, v }) => [u, v] as [number, number]) } };
  },
  oracle({ colors, edges }) {
    const nb = colors.map((_, k) => edges.flatMap(([a, b]) => (a === k ? [b] : b === k ? [a] : [])));
    let answer = 0;
    const walk = (k: number, from: number): { count: number; hues: Set<number> } => {
      const hues = new Set<number>([colors[k] as number]);
      let count = 1;
      for (const j of nb[k] ?? []) {
        if (j === from) continue;
        const sub = walk(j, k);
        count += sub.count;
        for (const h of sub.hues) hues.add(h);
      }
      if (hues.size === 1) answer = Math.max(answer, count);
      return { count, hues };
    };
    walk(0, -1);
    return answer;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Check every subtree separately',
    idea: 'Root the tree at node 0 so every node knows its parent. Then, for each node in turn, walk its whole subtree with a stack, counting the nodes and noting whether any has a colour different from the subtree root. Keep the largest count whose subtree stayed one colour.',
    watch: ['a', 'b', 'adj', 'parent', 'order', 'h', 'x', 'y', 'v', 'stack', 'count', 'ok', 'best'],
    listing: `function solve({ colors, edges }) {
  const n = colors.length;
  const adj = Array.from({ length: n }, () => []);
  let a = 0;
  let b = 0;
  for ([a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  let h = 0;
  let x = 0;
  let y = 0;
  while (h < order.length) {
    x = order[h];
    h++;
    for (y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        order.push(y);
      }
    }
  }
  let best = 0;
  let v = 0;
  let stack = [];
  let count = 0;
  let ok = true;
  for (v = 0; v < n; v++) {
    stack = [v];
    count = 0;
    ok = true;
    while (stack.length > 0) {
      x = stack.pop();
      count++;
      if (colors[x] !== colors[v]) {
        ok = false;
      }
      for (y of adj[x]) {
        if (y !== parent[x]) {
          stack.push(y);
        }
      }
    }
    if (ok && count > best) {
      best = count;
    }
  }
  return best;
}`,
    notes: [
      header,
      ...rooting,
      N(25, 'Starts the answer at 0.', 'Any single node is a one-colour subtree, so the first check will raise it.', 'A plain number holding the best size so far.', 'Starting at 1 is also safe since a tree has at least one node.', 'A running maximum.'),
      N(26, 'Declares v, the subtree root being checked.', 'Every node is tried as a subtree root once.', 'Declared before the loop so the trace shows it.', 'A const in the header would hide it from later steps.', 'The outer loop of a per-node check.'),
      N(27, 'Declares the stack used to walk one subtree.', 'A stack visits every node below v without recursion.', 'Starts empty and is reset for every v.', 'Recursion would read nicely but adds call frames.', 'Iterative depth-first walk.'),
      N(28, 'Declares count, the nodes seen in this subtree.', 'The size of a valid subtree is the candidate answer.', 'Reset for every v.', 'Collecting the nodes in a list and taking its length is wasteful.', 'Counting while walking.'),
      N(29, 'Declares ok, whether the subtree is one colour so far.', 'A single mismatch rules this subtree out.', 'Reset to true for every v.', 'Stopping at the first mismatch is faster but this keeps the walk simple.', 'A flag that can only switch off.'),
      N(30, 'Tries every node v as the subtree root.', 'The largest one-colour subtree could hang from any node.', 'v runs from 0 to n - 1.', 'Only nodes whose children are all valid could qualify; that idea is the optimal method.', 'Brute force over all candidates.'),
      N(31, 'Starts the walk with v alone on the stack.', 'The subtree of v begins at v itself.', 'A fresh one-element array.', 'Reusing the old stack is safe since it is empty, but a fresh one reads more clearly.', 'Seeding a depth-first walk.'),
      N(32, 'Resets the node count to 0.', 'The previous subtree\'s count must not leak in.', 'count = 0 before the walk.', 'Starting at 1 and skipping v would complicate the loop.', 'Resetting per-candidate state.'),
      N(33, 'Assumes the subtree is one colour until shown otherwise.', 'Nothing has been compared yet.', 'ok = true before any colour is compared.', 'Counting mismatches would also work; a flag is enough.', 'Resetting per-candidate state.'),
      N(34, 'Keeps walking while nodes are waiting on the stack.', 'Every node below v must be seen to judge the subtree.', 'stack.length > 0 means work is left.', 'A queue would visit the same nodes in another order.', 'The loop of an iterative depth-first walk.'),
      N(35, 'Takes the most recently added node.', 'It is the next node of the subtree to check.', 'pop() removes and returns the last element.', 'shift() would turn this into a breadth-first walk; either is fine.', 'Popping in an iterative DFS.'),
      N(36, 'Counts this node as part of the subtree.', 'The subtree size is the number of nodes popped.', 'count grows by one.', 'Collecting the nodes and measuring the list afterwards costs extra memory.', 'Counting visited nodes.'),
      N(37, 'Checks whether this node\'s colour differs from v\'s.', 'One different colour anywhere spoils the whole subtree.', 'Compares colors[x] with colors[v].', 'Comparing with the parent\'s colour would also work in a connected walk.', 'Testing a uniformity condition.'),
      N(38, 'Marks the subtree as mixed.', 'This subtree cannot be the answer any more.', 'ok becomes false and stays false.', 'Breaking out early saves steps; the walk is kept whole for clarity.', 'Switching off a flag on the first failure.'),
      N(40, 'Looks at each neighbour y of x.', 'x\'s children belong to v\'s subtree too.', 'for...of over the neighbour list.', 'A children list built earlier would skip the parent test.', 'Expanding a node in a tree walk.'),
      N(41, 'Skips the neighbour above x.', 'Going up would leave v\'s subtree.', 'y !== parent[x] keeps only children.', 'Without this the walk would cover the whole tree every time.', 'Walking downward in a rooted tree.'),
      N(42, 'Puts the child on the stack to check later.', 'Every child\'s subtree is part of v\'s subtree.', 'push adds y on top.', 'Recursing into y directly would be the recursive version.', 'Pushing work in an iterative DFS.'),
      N(46, 'Checks whether this subtree is one colour and larger than the best.', 'Only uniform subtrees count, and only a larger one improves the answer.', 'Both parts must hold.', 'Math.max inside if (ok) does the same.', 'Updating a running maximum under a condition.'),
      N(47, 'Records this subtree\'s size as the new best.', 'It is the largest one-colour subtree seen so far.', 'best = count, replacing the old value.', 'Also storing v would let us show where it is.', 'Updating a running maximum.'),
      N(50, 'Returns the largest one-colour subtree size.', 'Every node has been tried as a subtree root.', 'best is at least 1 because leaves are always one colour.', 'Returning the root of that subtree is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n nodes walks its own subtree, which can hold up to n nodes (a long chain), so the work is O(n²). The adjacency list, parents and stack take O(n).' },
  },
  optimal: {
    name: 'One bottom-up pass (tree DP)',
    idea: 'Visit the nodes in reverse breadth-first order, so every child is finished before its parent. Each node keeps its subtree size and a flag "my subtree is one colour". A child adds its size to its parent, and switches the parent\'s flag off if the child is mixed or has a different colour. A node whose flag survives is a candidate.',
    watch: ['a', 'b', 'adj', 'parent', 'order', 'h', 'x', 'y', 'k', 'p', 'size', 'same', 'best'],
    listing: `function solve({ colors, edges }) {
  const n = colors.length;
  const adj = Array.from({ length: n }, () => []);
  let a = 0;
  let b = 0;
  for ([a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const parent = new Array(n).fill(-1);
  const order = [0];
  let h = 0;
  let x = 0;
  let y = 0;
  while (h < order.length) {
    x = order[h];
    h++;
    for (y of adj[x]) {
      if (y !== parent[x]) {
        parent[y] = x;
        order.push(y);
      }
    }
  }
  const size = new Array(n).fill(1);
  const same = new Array(n).fill(true);
  let best = 0;
  let k = 0;
  let p = 0;
  for (k = n - 1; k >= 0; k--) {
    x = order[k];
    if (same[x] && size[x] > best) {
      best = size[x];
    }
    p = parent[x];
    if (p < 0) {
      continue;
    }
    size[p] += size[x];
    if (!same[x] || colors[x] !== colors[p]) {
      same[p] = false;
    }
  }
  return best;
}`,
    notes: [
      header,
      ...rooting,
      N(25, 'Gives every node a subtree size of 1, itself.', 'Children will add their sizes to it as they finish.', 'fill(1) counts the node itself before any child reports.', 'Starting at 0 and adding 1 later is one more step per node.', 'Accumulating subtree sizes bottom-up.'),
      N(26, 'Marks every subtree as one colour until a child says otherwise.', 'A leaf is always one colour; a parent only loses the flag because of a child.', 'fill(true) for every node.', 'Storing the colour of the subtree (or -1 for mixed) carries the same information.', 'A per-node flag in tree DP.'),
      N(27, 'Starts the answer at 0.', 'The first finished node (a leaf) will raise it to at least 1.', 'A plain running maximum.', 'Starting at 1 is also safe for a non-empty tree.', 'A running maximum.'),
      N(28, 'Declares k, the position in the visiting order.', 'Declared up front so the trace shows it in every step.', 'It will run from the end of order back to 0.', 'A const inside the loop would hide it between passes.', 'Loop variables declared up front.'),
      N(29, 'Declares p, the parent of the node being finished.', 'The finished node reports to p.', 'Overwritten for each node.', 'Writing parent[x] everywhere works but reads worse.', 'Naming a value used several times.'),
      N(30, 'Walks the breadth-first order backwards.', 'Children come after their parent in that order, so backwards every child is finished first.', 'k runs from n - 1 down to 0.', 'A recursive post-order walk gives the same order but can overflow on a long chain.', 'Bottom-up processing of a rooted tree.'),
      N(31, 'Picks the node to finish now.', 'All its children have already reported to it.', 'Reads the entry at position k of order.', 'Sorting nodes by depth would also put children first.', 'Post-order without recursion.'),
      N(32, 'Checks whether this finished subtree is one colour and the largest so far.', 'Its size and flag are final now, so it can be judged.', 'Both conditions must hold.', 'Checking after the loop over all nodes would need another pass.', 'Judging a node once its subtree is complete.'),
      N(33, 'Records this subtree\'s size as the best.', 'It is the largest one-colour subtree finished so far.', 'best = size[x], replacing the old value.', 'Math.max(best, size[x]) inside if (same[x]) is the same.', 'Updating a running maximum.'),
      N(35, 'Looks up the parent of x.', 'x must now report its size and flag upward.', 'p = parent[x]; the root has -1.', 'Keeping a children list instead would make the parent do the collecting.', 'Passing results up a tree.'),
      N(36, 'Checks whether x is the root.', 'The root has nobody to report to.', 'Only the root has parent -1.', 'Stopping the loop at k = 1 and handling the root apart is longer.', 'Guarding the top of a tree.'),
      N(37, 'Skips the reporting step for the root.', 'There is no parent to update.', 'continue moves to the next pass, which ends the loop.', 'Wrapping the rest in if (p >= 0) works equally.', 'Skipping one special case in a loop.'),
      N(39, 'Adds x\'s subtree size to its parent\'s.', 'A parent\'s subtree is itself plus all its children\'s subtrees.', 'size[p] += size[x].', 'Counting nodes again from the parent would be the quadratic brute force.', 'Summing up a tree bottom-up.'),
      N(40, 'Checks whether x spoils its parent\'s single colour.', 'The parent stays one colour only if every child subtree is one colour and of the parent\'s colour.', 'Either x is mixed, or its colour differs from the parent\'s.', 'Comparing x\'s colour (not its children\'s) is enough: a one-colour subtree has its root\'s colour throughout.', 'Combining children\'s answers in tree DP.'),
      N(41, 'Marks the parent\'s subtree as mixed.', 'One bad child is enough to rule the parent out.', 'same[p] = false; it never turns true again.', 'Counting bad children would also work but a flag is enough.', 'Switching off a flag on the first failure.'),
      N(44, 'Returns the largest one-colour subtree size.', 'Every node has been finished and judged once.', 'best is at least 1 because leaves always qualify.', 'Returning the subtree root as well is a small extension.', 'The end of a tree DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the adjacency list, rooting the tree and the backward pass each touch every node and edge a constant number of times. The arrays size, same, parent and order take O(n).' },
  },
  teaching: {
    statement: 'A tree has n nodes numbered 0 to n - 1, given as n - 1 undirected links, and each node has a colour. Treat node 0 as the root, so the subtree of a node is that node together with everything below it. Return the number of nodes in the largest subtree whose nodes all have the same colour.',
    inputFormat: 'colors: one whole number per node (node k has colour colors[k]). edges: n - 1 lines "a b", each an undirected link between nodes a and b.',
    outputFormat: 'One whole number: the size of the largest single-colour subtree (at least 1, since a leaf always counts).',
    intuition: 'A subtree is one colour exactly when every child subtree is one colour and every child has the parent\'s colour. So if children are finished first, each node can be judged from its children\'s answers alone, and its size is 1 plus theirs.',
    bruteForce: 'For every node, walk its whole subtree and check the colours: O(n²) on a long chain, O(n) memory.',
    optimal: 'Root the tree with BFS, then go through the BFS order backwards, passing size and a one-colour flag from each child to its parent: O(n) time and memory.',
    edgeCases: ['A single node: the answer is 1.', 'The whole tree one colour: the answer is n.', 'Every child differs from its parent: only leaves qualify, so the answer is 1.', 'Edges may list the child first ("3 1"); direction comes from rooting at 0, not from the input order.'],
    mistakes: ['Checking only that each child has the parent\'s colour, forgetting that the child\'s own subtree must be one colour too.', 'Treating the edges as parent → child in the order given instead of rooting at node 0.', 'Recursing on a 100,000-node chain and overflowing the call stack.'],
    hints: ['What do you need to know about each child to decide whether the parent\'s subtree is one colour?', 'In what order must the nodes be processed so that every child is done before its parent?'],
    interview: 'Ask whether the tree is rooted at 0 and whether a subtree means a node and all its descendants. Start with the per-node walk, then show the bottom-up DP and mention an explicit order (or stack) to avoid deep recursion.',
  },
  examples: [
    { name: 'A one-colour branch below a mixed root', raw: { colors: '2, 2, 1, 2, 1, 1', edges: '0 1\n2 0\n1 3\n4 2\n2 5' }, why: 'Node 2 and its two children are all colour 1 (size 3); the root mixes colours. Some links are written child first.' },
    { name: 'Whole tree one colour', raw: { colors: '4, 4, 4, 4', edges: '0 1\n1 2\n1 3' }, why: 'Every node matches, so the whole tree (4 nodes) is the answer.' },
    { name: 'Single node', raw: { colors: '7', edges: '' }, why: 'The smallest tree: one node, no links, answer 1.' },
    { name: 'Chain where only the leaf qualifies', raw: { colors: '3, 3, 5, 3', edges: '0 1\n1 2\n2 3' }, why: 'Nodes 0 and 1 share a colour but sit above a different one, so the mixed flag is passed upward; only the leaf counts.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hues = randInt(rand, 1, 3);
    const colors = Array.from({ length: n }, () => randInt(rand, 1, hues));
    return { colors: colors.join(', '), edges: randomTree(rand, n).map(([a, b]) => `${S(a)} ${S(b)}`).join('\n') };
  },
});
