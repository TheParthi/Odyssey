import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: TreeNode;
  readonly k: number;
  /** The tree in level order, for the picture and the oracle. */
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

const header = solveNote(
  'returns the value of the leaf reached in the fewest edges from the node whose value is k (the smallest such leaf on a tie)',
  'root and k',
  'A plain function keeps the two phases (gather facts, then measure) in one readable place.',
  'Nearest-exit questions on a tree, such as the closest terminal station to a given junction.',
);

/** Level-order layout of the tree. */
function shapeOf(root: TreeNode): Shape[] {
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const n = queue.shift();
    if (n === undefined) break;
    order.push(n);
    if (n.left !== null) queue.push(n.left);
    if (n.right !== null) queue.push(n.right);
  }
  const ids = new Map(order.map((n, i) => [n, i] as const));
  return order.map((n, i) => ({
    id: i,
    value: n.val,
    left: n.left === null ? null : (ids.get(n.left) ?? null),
    right: n.right === null ? null : (ids.get(n.right) ?? null),
  }));
}

function picture(v: Vars, input: In): Viz {
  const idOf = (x: unknown): number | undefined => (typeof x === 'number' ? input.shape.find((s) => s.value === x)?.id : undefined);
  const current = idOf(v['node.val']) ?? idOf(v['v']) ?? null;
  const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<unknown>)] : [];
  const marked = [input.k, ...nums(v['pathK']), ...nums(seen)].map(idOf).filter((x): x is number => x !== undefined);
  const queue = nums(v['level']).map(idOf).filter((x): x is number => x !== undefined);
  const output: number[][] = [];
  if (Array.isArray(v['pathK'])) output.push(nums(v['pathK']));
  if (Array.isArray(v['leaf'])) output.push(nums(v['leaf']));
  if (Array.isArray(v['leaves'])) output.push(nums(v['leaves']));
  const best = v['best'];
  if (typeof best === 'number' && best >= 0) output.push([best]);
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: [...new Set(marked)], queue, output };
}

export const closestLeafInABinaryTree = problem<In, number>({
  id: 'closest-leaf-in-a-binary-tree',
  title: 'Closest Leaf in a Binary Tree',
  source: restCredit(575, 'Closest Leaf in a Binary Tree', [
    tufPage('closest-leaf-in-a-binary-tree', 'Closest Leaf in a Binary Tree'),
    doocs(742, 'Closest Leaf in a Binary Tree'),
    leetcode('closest-leaf-in-a-binary-tree', 742, 'Closest Leaf in a Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0575'],
  fields: [
    { name: 'tree', label: 'Tree, level by level', hint: `Values row by row, null for a missing child: 40, 15, 70, null, 22. 1 to ${S(MAX_NODES)} distinct values from 1 to 99.` },
    { name: 'k', label: 'Start value k', hint: 'The value of a node that is in the tree.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99; k is one of them. (The original allows up to 1000 nodes with values up to 1000; nine keep every step readable.) When two leaves are equally close, the smaller value is returned so the answer is unique.`,
  parse(raw): Parsed<In> {
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 1, hi: 99 });
    if (!t.ok) return t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    const shape = shapeOf(t.input);
    const seen = new Set<number>();
    for (const s of shape) {
      if (seen.has(s.value)) return err('tree', `${S(s.value)} appears twice; every node needs its own value.`);
      seen.add(s.value);
    }
    const k = intValue(raw['k'], 'k', 1, 99);
    if (!k.ok) return k;
    if (!seen.has(k.input)) return err('k', `${S(k.input)} is not a value in the tree; k must name one of its nodes.`);
    return { ok: true, input: { root: t.input, k: k.input, shape } };
  },
  oracle({ shape, k }) {
    const parent = new Map<number, number>();
    const depth = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      for (const c of [s.left, s.right]) {
        if (c === null) continue;
        parent.set(c, s.id);
        depth.set(c, (depth.get(s.id) ?? 0) + 1);
      }
    }
    const start = shape.find((s) => s.value === k)?.id ?? 0;
    const gap = (a0: number, b0: number): number => {
      let a = a0;
      let b = b0;
      let steps = 0;
      while (a !== b) {
        if ((depth.get(a) ?? 0) >= (depth.get(b) ?? 0)) a = parent.get(a) ?? 0;
        else b = parent.get(b) ?? 0;
        steps++;
      }
      return steps;
    };
    let best = -1;
    let bestGap = Infinity;
    for (const s of shape) {
      if (s.left !== null || s.right !== null) continue;
      const g = gap(start, s.id);
      if (g < bestGap || (g === bestGap && s.value < best)) {
        best = s.value;
        bestGap = g;
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Root paths for k and every leaf',
    idea: 'Record the route from the root to k and the route from the root to every leaf. Two routes agree from the root down to the point where they split; the distance between their ends is the two lengths minus twice the shared part. Measure every leaf this way and keep the nearest.',
    watch: ['node.val', 'here', 'pathK', 'leafPaths', 'leaf', 'common', 'dist', 'val', 'best', 'bestDist'],
    listing: `function solve({ root, k }) {
  const leafPaths = [];
  let pathK = [];
  function walk(node, path) {
    if (node === null) {
      return;
    }
    const here = path.concat(node.val);
    if (node.val === k) {
      pathK = here;
    }
    if (node.left === null && node.right === null) {
      leafPaths.push(here);
    }
    walk(node.left, here);
    walk(node.right, here);
  }
  walk(root, []);
  let best = -1;
  let bestDist = Infinity;
  let leaf = null;
  for (leaf of leafPaths) {
    let common = 0;
    while (common < leaf.length && common < pathK.length && leaf[common] === pathK[common]) {
      common++;
    }
    const dist = leaf.length + pathK.length - 2 * common;
    const val = leaf[leaf.length - 1];
    if (dist < bestDist || (dist === bestDist && val < best)) {
      best = val;
      bestDist = dist;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the list that will hold one root route per leaf.', 'Every leaf is a candidate, and its route is what the distance is measured from.', 'An empty array; walk pushes a whole route each time it meets a leaf.', 'Keeping only the leaf values would lose the routes needed for the distance.', 'Collecting candidates in a first pass before scoring them.'),
      N(3, 'Starts the route to k as empty.', 'walk fills it in when it reaches the node whose value is k.', 'let, because the whole array is replaced once k is found.', 'A second search just for k would also work but walks the tree twice.', 'Capturing one special path during a general traversal.'),
      N(4, 'Declares walk, which visits node and everything below it, carrying the route from the root.', 'Each visit needs to know the full route above it to record it.', 'path holds the values from the root down to the parent of node.', 'An explicit stack of (node, route) pairs would avoid recursion.', 'Pre-order traversal that passes state down to the children.'),
      N(5, 'Checks whether the walk stepped past a leaf.', 'An empty spot has no value and no children to visit.', 'A comparison of node with null.', 'Checking both children before each call would spread the same test over two places.', 'The base case of nearly every tree recursion.'),
      N(6, 'Stops this call because there is nothing here.', 'No route ends at an empty spot, so nothing is recorded.', 'A bare return hands control back to the parent call.', 'Returning a value would be pointless because walk only records.', 'Ending a recursion branch early.'),
      N(8, 'Builds the route from the root down to this node.', 'Every route below this node starts with this one.', 'concat returns a new array, so siblings never share or spoil each other\'s routes.', 'push and pop on one shared array use less memory but need careful undoing.', 'Copying path state for each branch of a recursion.'),
      N(9, 'Checks whether this node is the start node k.', 'The route to k is one of the two routes in every distance.', 'Values are distinct, so comparing values identifies the node.', 'Comparing node objects would work if k were given as a node.', 'Spotting a target while walking for something else.'),
      N(10, 'Remembers the route from the root to k.', 'Each leaf will be compared with this route to find where they split.', 'here is a fresh array, so later visits cannot change it.', 'Storing only the depth of k would not show where routes split.', 'Saving a found path for later comparison.'),
      N(12, 'Checks whether this node is a leaf.', 'Only leaves are candidate answers.', 'A leaf has no left child and no right child.', 'Testing after the recursive calls would work equally well.', 'Recognising leaves in a binary tree.'),
      N(13, 'Saves the route to this leaf.', 'Its distance to k is measured later from this route.', 'push adds the whole route array as one entry.', 'Measuring right away would need the route to k, which may not be known yet.', 'Gathering candidates before the scoring pass.'),
      N(15, 'Visits the left subtree with the longer route.', 'Leaves and k may be anywhere below this node.', 'A recursive call; here becomes the child\'s path.', 'The order of the two calls does not change the result.', 'Pre-order traversal: node, left, right.'),
      N(16, 'Visits the right subtree with the same route.', 'The right side holds the rest of the candidates below this node.', 'A recursive call with the same here array, which neither call changes.', 'Skipping it would miss half of the leaves.', 'Pre-order traversal: node, left, right.'),
      N(18, 'Runs the walk over the whole tree.', 'After it, pathK and leafPaths hold every route needed.', 'The root starts with an empty route above it.', 'Starting from k instead would need parent links, which this tree lacks.', 'Starting a traversal from the root.'),
      N(19, 'Starts the best leaf as -1, meaning none measured yet.', 'Values are 1 or more, so -1 can never be a real leaf.', 'The first leaf always replaces it because bestDist starts at Infinity.', 'Using null would also mark "none yet" but complicates the comparison.', 'A sentinel for a running best.'),
      N(20, 'Starts the best distance as Infinity.', 'Any real distance is smaller, so the first leaf is always taken.', 'Infinity compares larger than every number.', 'Using the node count plus one also works as a large enough start.', 'Initialising a running minimum.'),
      N(21, 'Declares the loop variable before the loop.', 'Declaring it once lets the picture show the current leaf route on every step.', 'It is set to each recorded route in turn by the loop below.', 'Declaring it inside the for header is the usual style.', 'Keeping a loop variable visible in a traced listing.'),
      N(22, 'Takes each recorded leaf route in turn.', 'Every leaf must be measured to be sure the nearest one is found.', 'leaf becomes the route array from the root to that leaf.', 'Stopping early is not safe because a later leaf may be nearer.', 'Scoring every candidate in a list.'),
      N(23, 'Starts the count of shared values at zero.', 'The two routes agree for a while from the root and then split.', 'common will count how many leading values match.', 'Comparing from the ends would not work because routes have different lengths.', 'Measuring a common prefix of two lists.'),
      N(24, 'Keeps going while both routes still agree at position common.', 'The split point tells how far up from each end the routes meet.', 'The length checks come first so the reads never go past an end.', 'A for loop with a break would do the same.', 'Finding the longest common prefix of two lists.'),
      N(25, 'Moves one position deeper on both routes.', 'They still agree at this position, so it is shared.', 'common grows by one.', 'Recording the shared value itself is not needed; only the count matters.', 'Advancing through a common prefix.'),
      N(27, 'Computes the number of edges between k and this leaf.', 'Going up from k to the split and down to the leaf uses every unshared value once.', 'Each route\'s values past the shared part are edges walked, so subtract 2 × common.', 'Counting edges by a breadth-first search would need parent links.', 'Tree distance from two root paths.'),
      N(28, 'Reads the leaf\'s own value from the end of its route.', 'The answer is the leaf value, not its route.', 'The last element of the route is the leaf itself.', 'Storing leaf values separately would duplicate data.', 'Reading the endpoint of a recorded path.'),
      N(29, 'Checks whether this leaf is nearer, or equally near with a smaller value.', 'The answer must be unique, so ties go to the smaller value.', 'Both parts compare against the best found so far.', 'Collecting all nearest leaves and sorting would also work.', 'Running minimum with a tie-break rule.'),
      N(30, 'Records this leaf as the best so far.', 'It beat every leaf measured before it.', 'Stores the leaf value.', 'Storing the whole route would also allow showing the path.', 'Updating a running best.'),
      N(31, 'Records this leaf\'s distance as the best so far.', 'Later leaves must beat this distance to replace it.', 'Stores the edge count.', 'Recomputing it later would waste work.', 'Updating a running best.'),
      N(34, 'Returns the value of the nearest leaf.', 'Every leaf has been measured, so best is final.', 'A tree always has at least one leaf, so best is never -1 here.', 'Returning the distance too would need a pair.', 'Reporting a running best after the loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of up to n leaves stores a route of up to n values, and each route is compared with the route to k in up to n steps.' },
  },
  optimal: {
    name: 'Parent links, then breadth-first search from k',
    idea: 'A tree is a graph whose edges just happen to point downward. Record each node\'s parent so the walk can also go up, then spread out from k one ring at a time: children and parent are all one edge away. The first ring that contains a leaf holds the nearest leaves; the smallest of them is the answer.',
    watch: ['node.val', 'byVal.size', 'up', 'level', 'seen', 'leaves', 'next', 'v', 'w'],
    listing: `function solve({ root, k }) {
  const byVal = new Map();
  const up = new Map();
  const seen = new Set([k]);
  let level = [k];
  let leaves = [];
  let next = [];
  let v = k;
  let w = null;
  function link(node, parentVal) {
    if (node === null) {
      return;
    }
    byVal.set(node.val, node);
    up.set(node.val, parentVal);
    link(node.left, node.val);
    link(node.right, node.val);
  }
  link(root, null);
  while (level.length > 0) {
    leaves = level.filter((x) => byVal.get(x).left === null && byVal.get(x).right === null);
    if (leaves.length > 0) {
      return Math.min(...leaves);
    }
    next = [];
    for (v of level) {
      for (w of [byVal.get(v).left?.val, byVal.get(v).right?.val, up.get(v)]) {
        if (w !== undefined && w !== null && !seen.has(w)) {
          seen.add(w);
          next.push(w);
        }
      }
    }
    level = next;
  }
}`,
    notes: [
      header,
      N(2, 'Creates a lookup from a value to its node.', 'The search moves between values, and needs the node to read its children.', 'A Map keyed by value; values are distinct, so each key names one node.', 'Moving node objects through the search directly also works but is harder to show.', 'Indexing nodes by a unique key.'),
      N(3, 'Creates a lookup from a value to its parent\'s value.', 'The tree only points downward; the nearest leaf may be reached by going up first.', 'A Map from child value to parent value, with null for the root.', 'Adding a parent field to every node would change the input.', 'Turning a rooted tree into an undirected graph.'),
      N(4, 'Marks k as already reached.', 'The search must never go back to a node it has seen, or it would loop between parent and child.', 'A Set holding the start value.', 'Passing the previous node along each step only works for single paths, not rings.', 'The visited set of a breadth-first search.'),
      N(5, 'Makes k the first ring of the search, at distance 0.', 'k itself may be a leaf, in which case the answer is k.', 'level holds every value at the current distance from k.', 'A single queue with distances attached also works; rings make ties easy.', 'Level-by-level breadth-first search.'),
      N(6, 'Prepares the list of leaves found in the current ring.', 'It is refilled for every ring; declaring it here keeps it visible in every step.', 'An empty array for now.', 'Declaring it inside the loop with const is the usual style.', 'Declaring search state up front in a traced listing.'),
      N(7, 'Prepares the next ring of the search.', 'Each pass builds the ring one edge further out here.', 'An empty array for now; it is replaced on every pass.', 'Declaring it inside the loop with const is the usual style.', 'Declaring search state up front in a traced listing.'),
      N(8, 'Declares the value being expanded, starting at k.', 'The loop below sets it to each value of the ring in turn.', 'let, so the for loop can assign to it.', 'for (const v of level) declares it inside the loop instead.', 'Keeping a loop variable visible in a traced listing.'),
      N(9, 'Declares the neighbour being looked at.', 'The inner loop sets it to each neighbour of v in turn.', 'Starts as null, meaning no neighbour yet.', 'for (const w of ...) declares it inside the loop instead.', 'Keeping a loop variable visible in a traced listing.'),
      N(10, 'Declares link, which fills both lookups for node and everything below it.', 'Every node must be known before the search can step to it.', 'parentVal is the value of the node above, or null at the root.', 'An explicit stack would do the same without recursion.', 'A pre-order walk that records parent pointers.'),
      N(11, 'Checks whether link stepped past a leaf.', 'An empty spot has nothing to record.', 'A comparison of node with null.', 'Checking children before each call would need two tests.', 'The base case of a tree recursion.'),
      N(12, 'Stops this call because there is nothing here.', 'No node exists to record at an empty spot.', 'A bare return to the parent call.', 'There is no useful value to return from link.', 'Ending a recursion branch early.'),
      N(14, 'Records this node under its value.', 'Later the search turns a value back into a node to read its children.', 'Map.set with the value as key.', 'An array indexed by value would also work since values are 1 to 99.', 'Building an index during a traversal.'),
      N(15, 'Records the value of this node\'s parent.', 'This is the one edge the tree itself does not let you follow.', 'Map.set from child value to parentVal.', 'Storing the parent node instead of its value would work too.', 'Recording parent pointers.'),
      N(16, 'Visits the left child, naming this node as its parent.', 'Every node below needs its parent recorded.', 'A recursive call passing node.val as parentVal.', 'The order of the two calls does not matter here.', 'Pre-order traversal passing the parent down.'),
      N(17, 'Visits the right child, naming this node as its parent.', 'The right side needs its parents recorded too.', 'A recursive call passing node.val as parentVal.', 'Skipping it would leave half the tree unreachable.', 'Pre-order traversal passing the parent down.'),
      N(19, 'Fills both lookups for the whole tree.', 'The search below needs every node and every parent.', 'The root has no parent, so null is passed.', 'Building the lookups lazily during the search would mix two jobs.', 'Preparing a graph view of a tree.'),
      N(20, 'Repeats while there is a ring left to look at.', 'Each pass looks one edge further from k than the last.', 'The ring becomes empty only if every node was seen, which cannot happen before a leaf is found.', 'A for loop over distances would need a separate stop rule.', 'The outer loop of a breadth-first search.'),
      N(21, 'Picks out the leaves in this ring.', 'Leaves in the nearest ring that has any are the closest leaves.', 'A leaf has no left and no right child.', 'Checking each value inside the inner loop would find them one by one.', 'Filtering a frontier for goal nodes.'),
      N(22, 'Checks whether this ring holds any leaf.', 'The first ring with a leaf is the nearest distance, so the search can stop.', 'An array length test on leaves.', 'Stopping on the very first leaf met would ignore the tie rule.', 'Early exit in a breadth-first search.'),
      N(23, 'Returns the smallest leaf value in this ring.', 'All these leaves are equally near; the smaller value is the agreed tie-break.', 'Math.min over the spread array.', 'Sorting the ring first would also work but does more.', 'Breaking ties deterministically.'),
      N(25, 'Starts the next ring as empty.', 'It will hold every unseen neighbour of this ring.', 'A fresh array on every pass.', 'Appending to one long queue mixes rings and needs a counter.', 'Building the next frontier.'),
      N(26, 'Takes each value in the current ring.', 'Every node at this distance can lead to nodes one edge further.', 'v is a value; its node comes from byVal.', 'Processing in any order gives the same next ring.', 'Expanding a frontier.'),
      N(27, 'Takes each neighbour of v: left child, right child and parent.', 'In the graph view these are exactly the nodes one edge away.', 'Missing children give undefined through ?. and the root\'s parent is null.', 'Writing three separate ifs would repeat the same body three times.', 'Listing neighbours in an undirected tree.'),
      N(28, 'Checks that the neighbour exists and has not been reached.', 'Missing neighbours are skipped, and seen nodes are already at a shorter distance.', 'Three tests joined by &&; the cheap ones come first.', 'Adding everything and filtering later would grow the ring needlessly.', 'The visited check of a breadth-first search.'),
      N(29, 'Marks the neighbour as reached.', 'Marking on adding stops the same node joining the ring twice.', 'Set.add puts w into seen.', 'Marking when taking it out instead can add duplicates.', 'Marking nodes when they enter the frontier.'),
      N(30, 'Adds the neighbour to the next ring.', 'It is one edge further from k than the current ring.', 'push appends w to next.', 'A queue with distances would hold the same information.', 'Growing the next frontier.'),
      N(34, 'Moves on to the next ring.', 'The current ring had no leaf, so look one edge further.', 'level now points to next.', 'Copying values over one by one is not needed.', 'Advancing a level-by-level search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the two lookups visits every node once, and the search adds every node to a ring at most once with three neighbours each. The lookups, the seen set and the rings each hold up to n values.' },
  },
  teaching: {
    statement: 'You are given a binary tree whose node values are all different, and a value k that belongs to one of its nodes. Moving along edges in any direction (down to a child or up to a parent), find the leaf that can be reached from that node in the fewest edges. A leaf is a node with no children; the node k itself counts if it is a leaf. If several leaves are equally close, report the smallest of their values.',
    inputFormat: 'tree: the node values written level by level, null for a missing child. k: the value of the starting node.',
    outputFormat: 'The value of the nearest leaf to node k, as one whole number.',
    intuition: 'The nearest leaf is not always below k: going up to a parent and down another branch can be shorter. Once the tree has parent links it is just an undirected graph, and the nearest anything in an unweighted graph is found by a breadth-first search.',
    bruteForce: 'Record the root route to k and to every leaf. The distance between k and a leaf is the two route lengths minus twice their shared beginning. Measure every leaf and keep the nearest. O(n²) time and memory for the routes.',
    optimal: 'One walk records each node\'s parent; then a breadth-first search from k, ring by ring, stops at the first ring that contains a leaf and returns the smallest leaf there. O(n) time and memory.',
    edgeCases: [
      'k is itself a leaf: the answer is k at distance 0.',
      'A single-node tree: the root is a leaf, so the answer is that value.',
      'The nearest leaf is reached by going up first, not by going down from k.',
      'A tree shaped like a line: the only leaf is the bottom node, whatever k is.',
    ],
    mistakes: [
      'Searching only below k, which misses a closer leaf through the parent.',
      'Treating a node with one child as a leaf; a leaf has no children at all.',
      'Forgetting the visited set, so the search bounces between a child and its parent forever.',
    ],
    hints: ['Can the nearest leaf be somewhere other than inside the subtree of k?', 'If every node knew its parent, what kind of structure would the tree become, and how do you find the nearest target in it?'],
    interview: 'Point out early that the answer may lie above k, then propose parent links plus a breadth-first search. Mention the tie rule you use, and that the root route version works but costs O(n²).',
  },
  examples: [
    { name: 'Shorter by going up', raw: { tree: '50, 25, 75, 12, 37, null, 90, 6, null, null, null, null, null, 3, null, 1', k: '12' }, why: 'Below 12 the leaf 1 is three edges away, but going up to 25 and down to 37 takes only two, so the answer is 37.' },
    { name: 'Tie between two leaves', raw: { tree: '50, 25, 75, 12, 37, null, 90, 6, null, null, null, null, null, 3, null, 1', k: '50' }, why: 'From the root, 37 and 90 are both two edges away; the smaller value, 37, is returned.' },
    { name: 'k is a leaf', raw: { tree: '18, 9, 30, 4, 13', k: '13' }, why: '13 has no children, so it is its own nearest leaf at distance 0.' },
    { name: 'Single node', raw: { tree: '7', k: '7' }, why: 'The smallest tree: the root is also a leaf.' },
    { name: 'Line-shaped tree', raw: { tree: '4, 9, null, 2', k: '4' }, why: 'The root has one child, so it is not a leaf; the only leaf, 2, is two edges down.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 60 }, (_, i) => i + 1);
    const take = (): number => {
      const at = randInt(rand, 0, pool.length - 1);
      const x = pool[at] ?? 1;
      pool.splice(at, 1);
      return x;
    };
    const root: TreeNode = { val: take(), left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.2;
    for (let i = 1; i < n; i++) {
      const node: TreeNode = { val: take(), left: null, right: null };
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const k = all[randInt(rand, 0, all.length - 1)]?.val ?? root.val;
    return { tree: writeLevelTree(root), k: S(k) };
  },
});
