import type { Parsed, Viz } from '../../../types.js';
import { type Edge, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** An N-ary tree: node k is the k-th value in level order (root 0); children[k] lists its children. */
interface In {
  readonly vals: number[];
  readonly children: number[][];
}

const MAX_NODES = 12;

const header = solveNote(
  'returns the number of edges on the longest path between any two nodes of the N-ary tree',
  'children (for each node, by level-order position, the positions of its children)',
  'A plain function with an inner recursive helper; the tree is already a list of child lists.',
  'Measuring the widest span of an org chart, a file system or any tree where nodes have many children.',
);

const isNull = (t: string): boolean => t.toLowerCase() === 'null';

/** Reads LeetCode-style level order: the root, null, then each node's children followed by null. */
function naryLevelOrder(raw: string | undefined, field: string, maxNodes: number): Parsed<In> {
  const tokens = (raw ?? '').split(/[\s,]+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return err(field, 'Enter the tree in level order, like 1, null, 2, 3 (the root, then null, then each node\'s children followed by null).');
  for (const t of tokens) if (!isNull(t) && !/^\d+$/.test(t)) return err(field, `"${t}" is neither a whole number nor null.`);
  const first = tokens[0] as string;
  if (isNull(first)) return err(field, 'The first entry is the root, so it cannot be null.');
  if (tokens.length > 1 && !isNull(tokens[1] as string)) return err(field, 'The root must be followed by null before its children start.');
  const vals = [Number(first)];
  const children: number[][] = [[]];
  let p = 0;
  for (const t of tokens.slice(2)) {
    if (isNull(t)) {
      p++;
      continue;
    }
    if (p >= vals.length) return err(field, `The value ${t} has no parent: there are more null-separated groups than nodes before it.`);
    if (vals.length >= maxNodes) return err(field, `More than ${S(maxNodes)} nodes; the limit is ${S(maxNodes)}.`);
    const v = Number(t);
    if (v > 99) return err(field, `${t} is over 99.`);
    vals.push(v);
    children.push([]);
    children[p]?.push(vals.length - 1);
  }
  if (vals[0] !== undefined && vals[0] > 99) return err(field, `${first} is over 99.`);
  return { ok: true, input: { vals, children } };
}

/** Random tree in level order, as text. */
function randomNaryText(rand: () => number, maxNodes: number): string {
  const n = randInt(rand, 1, maxNodes);
  const chain = rand() < 0.2;
  const kids: number[] = [];
  let made = 1;
  for (let p = 0; p < made && made < n; p++) {
    const want = chain ? 1 : randInt(rand, p === 0 ? 1 : 0, 3);
    const k = Math.min(want, n - made);
    kids[p] = k;
    made += k;
  }
  const vals = Array.from({ length: made }, () => randInt(rand, 1, 99));
  const out: string[] = [S(vals[0] ?? 1), 'null'];
  let next = 1;
  for (let p = 0; p < made; p++) {
    for (let c = 0; c < (kids[p] ?? 0); c++) out.push(S(vals[next++] ?? 1));
    out.push('null');
  }
  while (out.length > 1 && out[out.length - 1] === 'null') out.pop();
  return out.join(', ');
}

const edgesOf = (children: ReadonlyArray<ReadonlyArray<number>>): Edge[] => children.flatMap((cs, p) => cs.map((c) => [p, c] as Edge));
const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const cur = num(v['v']) ?? num(v['u']);
  const parts = ['top1', 'top2', 'best'].flatMap((k) => (typeof v[k] === 'number' ? [`${k} = ${S(v[k])}`] : []));
  return graphViz(input.children.length, edgesOf(input.children), {
    directed: true,
    current: cur !== null && cur < input.children.length ? cur : null,
    frontier: parts,
    frontierLabel: 'Branch depths',
  });
}

/** Independent answer: two breadth-first searches over the undirected tree. */
function twoSweeps({ children }: In): number {
  const n = children.length;
  const nb: number[][] = Array.from({ length: n }, () => []);
  children.forEach((cs, p) => {
    for (const c of cs) {
      nb[p]?.push(c);
      nb[c]?.push(p);
    }
  });
  const sweep = (s: number): [number, number] => {
    const d = new Array<number>(n).fill(-1);
    d[s] = 0;
    const q = [s];
    let far = s;
    for (let k = 0; k < q.length; k++) {
      const x = q[k] as number;
      if ((d[x] ?? 0) > (d[far] ?? 0)) far = x;
      for (const y of nb[x] ?? []) {
        if (d[y] === -1) {
          d[y] = (d[x] ?? 0) + 1;
          q.push(y);
        }
      }
    }
    return [far, d[far] ?? 0];
  };
  return sweep(sweep(0)[0])[1];
}

export const diameterOfNaryTree = problem<In, number>({
  id: 'diameter-of-n-ary-tree',
  title: 'Diameter of N-ary Tree',
  source: restCredit(397, 'Diameter of N-ary Tree', [
    tufPage('diameter-of-n-ary-tree', 'Diameter of N-ary Tree'),
    doocs(1522, 'Diameter of N-Ary Tree'),
    leetcode('diameter-of-n-ary-tree', 1522, 'Diameter of N-Ary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0397'],
  fields: [
    {
      name: 'tree',
      label: 'Tree (level order)',
      hint: `The root, then null, then each node's children followed by null, in level order: 1, null, 2, 3, null, 4 gives root 1 with children 2 and 3, and 4 under 2. Values 0–99; up to ${S(MAX_NODES)} nodes. The picture numbers nodes by their position in this list (root = 0).`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values 0–99. (The original allows up to 10⁴ nodes and depth 1000.)`,
  parse: (raw) => naryLevelOrder(raw['tree'], 'tree', MAX_NODES),
  oracle: twoSweeps,
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Bend at every node, re-measuring heights each time',
    idea: 'Every path has one highest node where it bends. For each node, measure the height of each child\'s subtree from scratch, take the two tallest (plus one edge each) and add them. The largest such sum is the diameter, but the same heights are recomputed for every ancestor.',
    watch: ['u', 'h', 'top1', 'top2', 'best', 'most'],
    listing: `function solve({ children }) {
  let best = 0;
  let u = 0;
  let top1 = 0;
  let top2 = 0;
  let h = 0;
  function height(v) {
    let most = 0;
    for (const c of children[v]) {
      most = Math.max(most, height(c) + 1);
    }
    return most;
  }
  for (u = 0; u < children.length; u++) {
    top1 = 0;
    top2 = 0;
    for (const c of children[u]) {
      h = height(c) + 1;
      if (h > top1) {
        top2 = top1;
        top1 = h;
      } else if (h > top2) {
        top2 = h;
      }
    }
    best = Math.max(best, top1 + top2);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best, the longest path found, at 0.', 'A single node is a path of length 0, so 0 is the floor.', 'A plain number that only grows.', 'Starting at -1 would report -1 for a one-node tree.', 'A running maximum.'),
      N(3, 'Declares u, the node tried as the bend.', 'Declared once so the panel shows it throughout.', 'A plain let; the outer for loop sets it.', 'let u in the for header would hide it inside height calls.', 'Looping over every candidate.'),
      N(4, 'Declares top1, the tallest branch below u.', 'The longest path bending at u uses u\'s two tallest branches.', 'A plain number, reset for each u.', 'Sorting all branch heights and taking two also works, at extra cost.', 'Tracking the largest two values.'),
      N(5, 'Declares top2, the second tallest branch below u.', 'The second arm of the bend; 0 when u has fewer than two children.', 'A plain number, reset for each u.', 'Keeping a full list of heights is unnecessary; two suffice.', 'Tracking the largest two values.'),
      N(6, 'Declares h, the length of the branch through one child.', 'Each child\'s subtree height plus the edge down to it.', 'A plain number, set per child.', 'Computing it inside the comparisons would call height twice.', 'Scoring a candidate before comparing it.'),
      N(7, 'Declares height, which counts edges from v down to its deepest node.', 'The bend at u needs the heights of u\'s children.', 'A recursive inner function: a leaf has height 0.', 'A breadth-first search from v that counts levels works too.', 'Measuring a subtree recursively.'),
      N(8, 'Starts most, v\'s height, at 0.', 'A leaf has no children and height 0.', 'A local let, one per call.', 'Returning early for leaves is the same thing with an extra line.', 'The base case hidden in an empty loop.'),
      N(9, 'Visits each child c of v.', 'v\'s height is one more than its tallest child\'s.', 'for…of over v\'s list of child positions.', 'Math.max(...children[v].map(...)) needs a guard for leaves.', 'Recursing over all children of an N-ary node.'),
      N(10, 'Raises most to the child\'s height plus one if that is larger.', 'Going down to c costs one edge, then c\'s own height.', 'Calls height(c) recursively and keeps the larger value.', 'Caching heights in an array would stop the recomputation; that is the optimal idea.', 'Combining children\'s results.'),
      N(12, 'Returns v\'s height.', 'The caller adds one edge to reach v.', 'most holds the tallest child height plus one, or 0.', 'Returning the node count instead of edges would be off by one.', 'Returning from a recursive measure.'),
      N(14, 'Tries every node u as the highest point of the path.', 'Every path has exactly one highest node, so trying all covers every path.', 'u runs over every position 0 to n - 1.', 'Starting searches from every node (as in the edge-list version) also works.', 'Trying every candidate bend.'),
      N(15, 'Resets top1 for this u.', 'Branches of the previous u do not belong to this one.', 'Set to 0, the height of a missing branch.', 'Declaring top1 inside the loop would reset it too but hide it from the panel.', 'Resetting per-candidate state.'),
      N(16, 'Resets top2 for this u.', 'u may have fewer than two children; 0 stands for the missing arm.', 'Set to 0 before the children are scanned.', 'Using -Infinity would need a fix-up for leaves.', 'Resetting per-candidate state.'),
      N(17, 'Visits each child c of u.', 'Each child is the top of one possible arm of the bend.', 'for…of over u\'s list of children.', 'Visiting grandchildren directly would miss the edge counting.', 'Looping over the arms of a bend.'),
      N(18, 'Measures the arm through c: c\'s height plus the edge u–c.', 'That is how far a path can go down from u through c.', 'Calls height(c), recomputed from scratch, and adds 1.', 'A memo array of heights removes the recomputation.', 'Scoring one branch.'),
      N(19, 'Checks whether this arm beats the tallest so far.', 'If so it becomes top1 and the old tallest becomes the runner-up.', 'A strict comparison; ties fall to the else branch.', 'Using >= would also work but shuffles equal values for nothing.', 'Maintaining the top two values.'),
      N(20, 'Moves the old tallest arm down to second place.', 'The previous top1 is now the second tallest.', 'Copies top1 into top2 before top1 changes.', 'Doing these two lines in the other order would lose the old value.', 'Shifting a top-two record.'),
      N(21, 'Records this arm as the tallest.', 'h beat every arm seen so far.', 'A plain assignment.', 'Math.max would not also update top2.', 'Updating a top-two record.'),
      N(22, 'Otherwise checks whether this arm beats the second place.', 'An arm can be shorter than top1 but still the second tallest.', 'Runs only when h > top1 was false.', 'Skipping this branch would ignore equal or slightly shorter arms.', 'Maintaining the top two values.'),
      N(23, 'Records this arm as the second tallest.', 'It is the best partner for top1 so far.', 'A plain assignment.', 'Sorting all arms would also find it, at O(k log k).', 'Updating a top-two record.'),
      N(26, 'Raises best to the bend at u if that is longer.', 'The longest path with highest node u uses the two tallest arms.', 'top1 + top2 edges; Math.max keeps the larger.', 'Recording u as well would let us show where the bend is.', 'Updating a running maximum.'),
      N(28, 'Returns the longest bend found.', 'Every node was tried as the highest point of the path.', 'best holds the largest top1 + top2.', 'Returning top1 of the root would only give the longest path from the root.', 'The end of a try-every-candidate search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n nodes the heights below it are recomputed, which on a long chain adds up to about n²/2 visits. The recursion is as deep as the tree, O(n) at most.' },
  },
  optimal: {
    name: 'One post-order pass: heights up, best bend on the side',
    idea: 'Visit children before their parent. Each call returns its node\'s height (the tallest arm), and while it has both of the tallest arms in hand it records their sum as a candidate bend. One visit per node gives every height and every bend.',
    watch: ['v', 'h', 'top1', 'top2', 'best'],
    listing: `function solve({ children }) {
  let best = 0;
  function down(v) {
    let top1 = 0;
    let top2 = 0;
    let h = 0;
    for (const c of children[v]) {
      h = down(c) + 1;
      if (h > top1) {
        top2 = top1;
        top1 = h;
      } else if (h > top2) {
        top2 = h;
      }
    }
    best = Math.max(best, top1 + top2);
    return top1;
  }
  down(0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best, the longest path found, at 0.', 'A single node is a path of length 0.', 'A plain number that down raises as it returns.', 'Returning a pair (height, best) from down avoids the outer variable.', 'A running maximum shared by a recursion.'),
      N(3, 'Declares down, which returns v\'s height and records the best bend at v.', 'One visit per node gives both the height the parent needs and the bend at this node.', 'A recursive inner function that sees best.', 'An explicit stack in post-order does the same without recursion.', 'Post-order tree computations.'),
      N(4, 'Starts top1, v\'s tallest arm, at 0.', 'A leaf has no arms, so its height is 0.', 'A local let, one per call.', 'Keeping all arm lengths in a list and sorting is slower.', 'Tracking the largest two values.'),
      N(5, 'Starts top2, v\'s second tallest arm, at 0.', 'The bend needs two arms; a missing arm counts as 0.', 'A local let, one per call.', 'Using -Infinity would need fixing for nodes with one child.', 'Tracking the largest two values.'),
      N(6, 'Declares h, the length of the arm through one child.', 'Each child\'s returned height plus the edge down to it.', 'A local let set per child.', 'Calling down inside both comparisons would visit subtrees twice.', 'Scoring a candidate before comparing it.'),
      N(7, 'Visits each child c of v.', 'The children\'s heights must be known before v\'s (post-order).', 'for…of over v\'s list of children.', 'Visiting v before its children (pre-order) cannot know the heights.', 'Recursing over an N-ary node\'s children.'),
      N(8, 'Gets the arm through c: c\'s height plus one edge.', 'down(c) returns c\'s height and, on the way, records the best bend inside c\'s subtree.', 'A recursive call, then + 1 for the edge v–c.', 'Reading a stored height array would split the work into two passes.', 'Combining a child\'s result.'),
      N(9, 'Checks whether this arm beats v\'s tallest so far.', 'If so the old tallest becomes the runner-up.', 'A strict comparison; ties go to the else branch.', 'Using >= also works but moves equal values for nothing.', 'Maintaining the top two values.'),
      N(10, 'Moves the old tallest arm into second place.', 'It is now the second tallest.', 'Copies top1 into top2 first.', 'Swapping the two lines would lose the old top1.', 'Shifting a top-two record.'),
      N(11, 'Records this arm as the tallest.', 'h beat every arm seen so far at v.', 'A plain assignment.', 'Math.max alone would not update top2.', 'Updating a top-two record.'),
      N(12, 'Otherwise checks whether this arm beats second place.', 'A shorter arm can still be the best partner for top1.', 'Runs only when h > top1 was false.', 'Leaving this out ignores ties for the tallest arm.', 'Maintaining the top two values.'),
      N(13, 'Records this arm as the second tallest.', 'It is top1\'s best partner so far.', 'A plain assignment.', 'Sorting the arms would also find it, more slowly.', 'Updating a top-two record.'),
      N(16, 'Raises best to the bend at v if that is longer.', 'The longest path whose highest node is v joins v\'s two tallest arms.', 'top1 + top2 edges; Math.max keeps the larger.', 'Recording v too would let us show where the bend is.', 'Updating a running maximum.'),
      N(17, 'Returns v\'s height, its tallest arm.', 'The parent extends only one arm upward; a path cannot use two arms and go up.', 'top1 is the longest way down from v.', 'Returning top1 + top2 here is the classic bug: it double counts.', 'Returning from a post-order computation.'),
      N(19, 'Starts the pass at the root, position 0.', 'Every node is below the root, so one call visits them all.', 'The returned height is not needed; best is.', 'Calling down from every node would redo work, as the brute force does.', 'Launching a recursive pass.'),
      N(20, 'Returns the longest bend recorded anywhere.', 'Each node was considered as the highest point exactly once.', 'best was raised by every call of down.', 'Returning the root\'s height would miss paths that bend lower.', 'The end of a post-order pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'down runs once per node and looks at each child edge once. The recursion is as deep as the tree, O(n) for a chain, O(log n) for a bushy tree.' },
  },
  teaching: {
    statement: 'A rooted tree where a node may have any number of children (an N-ary tree) is given in level order. The length of a path is the number of edges on it. Return the length of the longest path between any two nodes. The path does not have to pass through the root.',
    inputFormat: 'tree: level order with null separators. The root comes first, then null; after that, the children of each node in level order, each group ended by null. Trailing nulls may be left off. The listing receives children: for each node (numbered by its position in this list, root = 0) the positions of its children.',
    outputFormat: 'One whole number: the number of edges on the longest path (0 for a single node).',
    intuition: 'Every path has one highest node where it turns from going up to going down. At that node it uses the two tallest branches. So if each node knows its children\'s heights, it can score the best path bending at itself and pass its own height up.',
    bruteForce: 'For every node, recompute the height of each child\'s subtree from scratch, add the two tallest (plus one edge each) and keep the maximum: O(n²) time on a long chain, O(n) recursion depth.',
    optimal: 'One post-order pass: each call returns its height and records top1 + top2 at its node as a candidate. O(n) time, O(depth) stack.',
    edgeCases: ['A single node: the answer is 0.', 'A chain (every node has one child): the answer is n - 1, and only top1 is ever used.', 'A node with one child has top2 = 0, so its bend is just one arm.', 'The longest path may bend below the root, never touching it.'],
    mistakes: ['Returning top1 + top2 to the parent instead of top1 (double counting).', 'Counting nodes instead of edges.', 'Only checking the bend at the root.', 'Updating top1 before copying the old value into top2.'],
    hints: ['Where does a path between two nodes turn around?', 'What does a parent need from each child: the child\'s best path, or the child\'s height?'],
    interview: 'State the bend argument, then the post-order pass with a running maximum. For a binary tree this is the familiar left + right; for N-ary keep the two largest child heights in one scan. Mention the iterative post-order if depth (up to 1000 here) worries the interviewer.',
  },
  examples: [
    { name: 'Bend at the root', raw: { tree: '7, null, 3, 8, 2, null, 4, 6, null, null, 9, null, 5' }, why: 'The longest path 5-4-3-7-2-9 turns at the root and has 5 edges.' },
    { name: 'Bend below the root', raw: { tree: '1, null, 2, null, 3, 4, 5, null, 6, null, 7' }, why: 'The best path 6-3-2-4-7 turns at node 2, not the root, and two arms tie for tallest, so the second-place branch is used.' },
    { name: 'Single node', raw: { tree: '5' }, why: 'One node, no edges: the answer is 0.' },
    { name: 'Chain', raw: { tree: '1, null, 2, null, 3, null, 4' }, why: 'A skewed tree: depth equals the number of nodes and the diameter is n - 1 = 3.' },
  ],
  generate: (rand) => ({ tree: randomNaryText(rand, MAX_NODES) }),
});
