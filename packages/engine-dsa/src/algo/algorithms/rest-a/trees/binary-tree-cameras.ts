import type { Parsed, Viz } from '../../../types.js';
import { err, levelTree, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { N, S, doocs, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

/** A tree node with a level-order id; every value is 0, so the id is what tells nodes apart. */
interface Node {
  readonly id: number;
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node;
  readonly n: number;
  /** parent[v] is the level-order id of v's parent, -1 for the root. */
  readonly parent: number[];
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 6;

const header = solveNote(
  'returns the fewest cameras needed so that every node is watched, where a camera watches its own node, its parent and its children',
  'the tree (as root, and also as n and a parent list for the brute force)',
  'A plain function fits: the tree is only read, and one count comes back.',
  'Placing the fewest sensors, routers or guards on a tree-shaped network so every point is next to one.',
);

/** Level-order ids, the parent list and the flat shape, all from the parsed tree. */
function build(root: TreeNode): In {
  const order: TreeNode[] = [];
  const queue: TreeNode[] = [root];
  while (queue.length > 0) {
    const t = queue.shift();
    if (t === undefined) break;
    order.push(t);
    if (t.left !== null) queue.push(t.left);
    if (t.right !== null) queue.push(t.right);
  }
  const ids = new Map(order.map((t, k) => [t, k] as const));
  const shape: Shape[] = order.map((t, k) => ({
    id: k,
    value: k,
    left: t.left === null ? null : (ids.get(t.left) ?? null),
    right: t.right === null ? null : (ids.get(t.right) ?? null),
  }));
  const parent: number[] = new Array<number>(order.length).fill(-1);
  for (const s of shape) {
    if (s.left !== null) parent[s.left] = s.id;
    if (s.right !== null) parent[s.right] = s.id;
  }
  const make = (t: TreeNode | null): Node | null => (t === null ? null : { id: ids.get(t) ?? 0, val: t.val, left: make(t.left), right: make(t.right) });
  const top = make(root) ?? { id: 0, val: 0, left: null, right: null };
  return { root: top, n: order.length, parent, shape };
}

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const vv = v['v'];
  const current = typeof id === 'number' ? id : typeof vv === 'number' && vv < input.n ? vv : null;
  const mask = v['mask'];
  const cams: number[] = typeof mask === 'number' ? input.shape.filter((s) => ((mask >> s.id) & 1) === 1).map((s) => s.id) : [];
  const output: number[][] = [];
  for (const k of ['cameras', 'best', 'cams']) {
    const x = v[k];
    if (typeof x === 'number') output.push([x]);
  }
  for (const k of ['l', 'r', 'top']) {
    const x = v[k];
    if (Array.isArray(x)) output.push(x.filter((y): y is number => typeof y === 'number'));
  }
  return { kind: 'tree', nodes: input.shape.map((s) => ({ ...s })), root: 0, current, visited: cams, queue: [], output };
}

/** Independent check: top-down recursion on (node, does its parent hold a camera). */
function fewest(shape: ReadonlyArray<Shape>): number {
  const kids = (v: number): number[] => {
    const s = shape[v];
    const out: number[] = [];
    if (s === undefined) return out;
    if (s.left !== null) out.push(s.left);
    if (s.right !== null) out.push(s.right);
    return out;
  };
  const f = (v: number, parentCam: boolean): number => {
    const cs = kids(v);
    const withCam = 1 + cs.reduce((a, c) => a + f(c, true), 0);
    const free = cs.reduce((a, c) => a + f(c, false), 0);
    if (parentCam) return Math.min(withCam, free);
    let byChild = Number.POSITIVE_INFINITY;
    for (const c of cs) {
      const forced = 1 + kids(c).reduce((a, g) => a + f(g, true), 0);
      byChild = Math.min(byChild, free - f(c, false) + forced);
    }
    return Math.min(withCam, byChild);
  };
  return f(0, false);
}

export const binaryTreeCameras = problem<In, number>({
  id: 'binary-tree-cameras',
  title: 'Binary Tree Cameras',
  source: xCredit('x066', 'Binary Tree Cameras', [
    page('TakeUForward article: "Binary Tree Cameras"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-tree-cameras'),
    doocs(968, 'Binary Tree Cameras'),
    leetcode('binary-tree-cameras', 968, 'Binary Tree Cameras'),
  ]),
  family: 'tree',
  catalogueIds: ['x066'],
  fields: [
    { name: 'tree', label: 'Tree, level by level (every value 0)', hint: `Zeros row by row, null for a missing child: 0, 0, null, 0, 0. 1 to ${S(MAX_NODES)} nodes. The picture labels nodes 0, 1, 2 … in level order.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes, every value 0. (The original allows up to 1,000 nodes; six keeps the brute force's 2^n camera plans traceable.)`,
  parse(raw): Parsed<In> {
    if ((raw['tree'] ?? '').trim() === '') return err('tree', 'Enter the tree level by level with 0 for every node, e.g. 0, 0, null, 0.');
    const t = levelTree(raw['tree'], 'tree', { maxNodes: MAX_NODES, lo: 0, hi: 0 });
    if (!t.ok) return t.errors[0]?.message.includes('outside') === true ? err('tree', 'Every node value must be 0; only the shape of the tree matters.') : t;
    if (t.input === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    return fewest(shape);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every set of cameras',
    idea: 'Each node either has a camera or not, so there are 2^n plans. Read each plan as a bit mask, skip it if it uses no fewer cameras than the best plan found so far, and otherwise check that every node is watched by itself, its parent or one of its children.',
    watch: ['best', 'mask', 'cams', 'ok', 'v', 'p', 'watched'],
    listing: `function solve({ n, parent }) {
  let best = n;
  for (let mask = 0; mask < 2 ** n; mask++) {
    const cams = mask.toString(2).split('1').length - 1;
    if (cams >= best) {
      continue;
    }
    let ok = true;
    for (let v = 0; v < n; v++) {
      const p = parent[v];
      const watched = ((mask >> v) & 1) === 1 || (p >= 0 && ((mask >> p) & 1) === 1) || parent.some((q, c) => q === v && ((mask >> c) & 1) === 1);
      if (!watched) {
        ok = false;
        break;
      }
    }
    if (ok) {
      best = cams;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best count at n, a camera on every node.', 'That plan always works, so the answer is never more than n.', 'best only goes down when a smaller valid plan is found.', 'Starting at Infinity also works but n is a real, valid plan.', 'Seeding a minimum with a known feasible answer.'),
      N(3, 'Walks through every camera plan as a bit mask from 0 to 2^n - 1.', 'Bit v of mask says whether node v has a camera, so every plan appears once.', 'mask counts up; 2 ** n is the number of plans.', 'Recursion choosing camera or not per node lists the same plans.', 'Enumerating all subsets with a bit mask.'),
      N(4, 'Counts the cameras in this plan.', 'The plan is only interesting if it beats the best so far.', 'Writes mask in binary and counts its 1 digits.', 'A loop testing each bit, or a bit trick, gives the same count.', 'Counting set bits.'),
      N(5, 'Checks whether this plan uses at least as many cameras as the best found.', 'Such a plan cannot improve the answer, so checking it is wasted work.', 'Compares cams with best.', 'Checking first and comparing later gives the same answer but slower.', 'Pruning candidates that cannot win.'),
      N(6, 'Skips to the next plan.', 'This plan cannot lower best.', 'continue jumps to the next mask.', 'Wrapping the rest in an else block does the same.', 'Pruning in a search loop.'),
      N(8, 'Assumes the plan works until a node is found unwatched.', 'One unwatched node is enough to reject the plan.', 'ok turns false at the first failure.', 'Counting watched nodes and comparing with n works too.', 'Checking that a property holds for all items.'),
      N(9, 'Checks every node v.', 'Every node in the tree must be watched.', 'v runs over 0 to n - 1.', 'Only nodes without a camera need the parent and child checks, but checking all is simpler.', 'Verifying a candidate against every constraint.'),
      N(10, 'Looks up v\'s parent.', 'A camera on the parent watches v.', 'parent[v] is -1 for the root.', 'Walking node objects would need a parent pointer anyway.', 'Reading a parent array.'),
      N(11, 'Decides whether v is watched: a camera on v, on its parent, or on one of its children.', 'A camera covers exactly those three kinds of neighbours.', 'Tests bit v, then bit p when there is a parent, then searches for a child c of v with its bit set.', 'Child lists built once would avoid the search through parent.', 'Testing coverage in a domination problem.'),
      N(12, 'Checks whether v is left unwatched.', 'Then this plan fails.', 'Negates watched.', 'Testing all nodes before deciding gives the same verdict, more slowly.', 'Early exit on a failed constraint.'),
      N(13, 'Marks the plan as failed.', 'One unwatched node ruins the plan.', 'ok becomes false.', 'Returning from a helper function would do the same.', 'Recording a failed check.'),
      N(14, 'Stops checking this plan.', 'The other nodes no longer matter.', 'break leaves the node loop.', 'Letting the loop run on wastes steps.', 'Early exit on a failed constraint.'),
      N(17, 'Checks whether every node was watched.', 'Only then is this plan a valid answer.', 'Reads the ok flag left by the node loop.', 'Testing v === n after the loop is another way to see no break happened.', 'Accepting a verified candidate.'),
      N(18, 'Records this plan\'s camera count as the new best.', 'It is valid and, thanks to line 5, uses fewer cameras.', 'best becomes cams.', 'Math.min(best, cams) also works but the prune already guarantees cams < best.', 'Updating a running minimum.'),
      N(21, 'Returns the fewest cameras of any valid plan.', 'Every plan has been tried or ruled out.', 'best holds the smallest count found.', 'Returning the mask instead would say where the cameras go.', 'Reporting the result of an exhaustive search.'),
    ],
    complexity: { time: 'O(n² · 2^n)', space: 'O(n)', reason: 'There are 2^n plans; checking one looks at n nodes, and finding a child by searching the parent list costs up to n each time. Only the parent list and a few counters are stored.' },
  },
  better: {
    name: 'Tree DP with three states per node',
    idea: 'For each node work out three numbers for its subtree: the fewest cameras if the node holds a camera, if it holds none but a child\'s camera watches it, and if it holds none and is still unwatched (its parent must then hold a camera). Each state is built from the children\'s states, so one post-order walk is enough.',
    watch: ['NONE', 'node.id', 'l', 'r', 'cam', 'seen', 'open', 'top'],
    listing: `function solve({ root, n }) {
  const NONE = n + 1;
  function dp(node) {
    if (node === null) {
      return [NONE, 0, 0];
    }
    const l = dp(node.left);
    const r = dp(node.right);
    const cam = 1 + Math.min(...l) + Math.min(...r);
    const seen = Math.min(l[0] + Math.min(r[0], r[1]), r[0] + Math.min(l[0], l[1]));
    const open = l[1] + r[1];
    return [cam, seen, open];
  }
  const top = dp(root);
  return Math.min(top[0], top[1]);
}`,
    notes: [
      header,
      N(2, 'Picks n + 1 to stand for "impossible".', 'No real plan needs more than n cameras, so any total of n + 1 or more can never win a minimum.', 'A plain number keeps the sums simple and prints clearly.', 'Infinity works in the maths but prints as null in the variables panel.', 'A sentinel value for impossible DP states.'),
      N(3, 'Declares dp(node): [with a camera, watched by a child, unwatched] for node\'s subtree.', 'Every node below node is watched in all three states; only node itself differs.', 'Returns three counts; nothing is shared between calls.', 'Two states are not enough: "unwatched" must be told apart so the parent knows to cover it.', 'Tree DP with several states per node.'),
      N(4, 'Checks for an empty spot below a leaf.', 'A missing child still has to report three numbers to its parent.', 'A comparison with null.', 'Handling missing children inside the formulas would need many special cases.', 'The base case of a tree recursion.'),
      N(5, 'Reports an empty subtree: no camera possible, already fine, needs nothing.', 'Nothing can be placed there, and nothing there needs watching.', 'NONE for the camera state, 0 for the other two.', 'Using 0 for the camera state would let a parent count a camera on a missing child.', 'Base values that make the formulas work at the leaves.'),
      N(7, 'Gets the left child\'s three numbers.', 'The node\'s states are built from them.', 'A recursive call, finished before this node: a post-order walk.', 'An explicit stack visiting children first does the same without recursion.', 'Post-order traversal: children first.'),
      N(8, 'Gets the right child\'s three numbers.', 'Both children must report first.', 'Another recursive call.', 'Visiting right first changes nothing.', 'Post-order traversal: children first.'),
      N(9, 'Works out the fewest cameras with a camera on this node.', 'The camera watches both children, so each child may be in any state, including unwatched.', '1 plus the smallest of each child\'s three numbers.', 'Forcing the children to be watched on their own would overcount.', 'Combining child states when the parent covers them.'),
      N(10, 'Works out the fewest cameras when a child\'s camera watches this node.', 'At least one child must hold a camera; the other child must be watched one way or another.', 'Tries the left child holding the camera and the right child holding it, and keeps the cheaper.', 'Allowing the other child to be unwatched would leave it uncovered, since this node has no camera.', 'Requiring at least one child in a given state.'),
      N(11, 'Works out the count when this node is still unwatched.', 'Then no child holds a camera, and each child must already be watched by its own children.', 'Adds the children\'s "watched by a child" numbers.', 'Using the children\'s camera state here would make this node watched after all.', 'A state that defers a decision to the parent.'),
      N(12, 'Returns the three counts to the parent.', 'The parent needs all three to pick its own states.', 'A new three-element array.', 'An object with named fields is the same with labels.', 'Returning several DP states at once.'),
      N(14, 'Gets the three numbers for the whole tree.', 'The root has no parent to cover it.', 'One call fills every node\'s states.', 'Adding a fake parent above the root is another way to finish.', 'Kicking off a post-order walk.'),
      N(15, 'Returns the cheaper of the root\'s two watched states.', 'The root has no parent, so its unwatched state is not allowed.', 'Math.min of top[0] and top[1].', 'Including top[2] would leave the root unwatched.', 'Reading the answer from the root\'s valid states.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and combines its children\'s three numbers in constant time. Only the call stack is kept, as deep as the tree height h.' },
  },
  optimal: {
    name: 'Greedy from the leaves: cover a node from its parent',
    idea: 'Never put a camera on a leaf: its parent watches the leaf and more. So walk the tree bottom-up and let each node report one of three words: "needs" (unwatched), "camera", or "covered". A node with a needy child must hold a camera; a node next to a camera child is covered; otherwise it asks its parent for help. If the root still needs help, give it a camera.',
    watch: ['cameras', 'node.id', 'left', 'right', 'rootState'],
    listing: `function solve({ root }) {
  let cameras = 0;
  function visit(node) {
    if (node === null) {
      return 'covered';
    }
    const left = visit(node.left);
    const right = visit(node.right);
    if (left === 'needs' || right === 'needs') {
      cameras++;
      return 'camera';
    }
    if (left === 'camera' || right === 'camera') {
      return 'covered';
    }
    return 'needs';
  }
  const rootState = visit(root);
  if (rootState === 'needs') {
    cameras++;
  }
  return cameras;
}`,
    notes: [
      header,
      N(2, 'Starts the camera count at 0.', 'Cameras are added one at a time as the walk decides on them.', 'A variable of solve that every visit call may raise.', 'Returning counts from each call and adding them works too.', 'A shared counter during a traversal.'),
      N(3, 'Declares visit(node), which places cameras below node and reports node\'s own state.', 'A parent can decide about itself once it knows what its children need.', 'Returns one of three words: needs, camera or covered.', 'Numbers 0, 1, 2 are the usual codes; words read more clearly in a trace.', 'Greedy post-order decisions on a tree.'),
      N(4, 'Checks for an empty spot below a leaf.', 'A missing child must not force a camera onto its parent.', 'A comparison with null.', 'Reporting "needs" here would put a camera on every leaf\'s parent for no reason.', 'The base case of a tree recursion.'),
      N(5, 'Reports an empty spot as already covered.', 'Nothing there needs watching, and it holds no camera to help anyone.', 'Returns the word covered.', 'Returning camera would wrongly mark its parent as watched.', 'Choosing a neutral base state.'),
      N(7, 'Visits the left subtree first and reads its state.', 'Decisions are made from the bottom up.', 'A recursive call; cameras below are placed during it.', 'A top-down walk cannot know whether the children need help.', 'Post-order traversal: children first.'),
      N(8, 'Visits the right subtree and reads its state.', 'Both children must report before node decides.', 'Another recursive call.', 'Visiting right first gives the same count.', 'Post-order traversal: children first.'),
      N(9, 'Checks whether a child is unwatched.', 'Only a camera here can still watch that child; its own children are done.', 'Tests either word for needs.', 'Waiting for the grandparent is too late: it does not reach the child.', 'The forced move of a greedy algorithm.'),
      N(10, 'Places a camera on this node.', 'It is the only spot left that can watch the needy child.', 'cameras grows by one.', 'Recording the node id in a list would also show where the cameras are.', 'Committing a greedy choice.'),
      N(11, 'Reports that this node holds a camera.', 'The parent is then watched by it.', 'Returns the word camera.', 'Returning covered would make the parent miss that it is watched.', 'Passing a decision up the tree.'),
      N(13, 'Checks whether a child holds a camera.', 'That camera already watches this node.', 'Tests either word for camera.', 'Checking this before the needs test would leave a needy child unwatched.', 'Recognising coverage from below.'),
      N(14, 'Reports this node as covered.', 'It needs no help and holds no camera.', 'Returns the word covered.', 'Placing a camera anyway would waste one.', 'Passing a state up the tree.'),
      N(16, 'Reports that this node needs its parent\'s camera.', 'Its children are covered without cameras, so nothing watches it yet; delaying lets one parent camera cover more.', 'Returns the word needs.', 'Placing the camera here instead can cost more: the parent covers this node, its siblings and its own parent.', 'The lazy choice that makes the greedy optimal.'),
      N(18, 'Runs the walk on the whole tree and keeps the root\'s state.', 'The root has no parent, so a "needs" there must be handled here.', 'Stores the word in rootState so the check below has no side effects.', 'Testing visit(root) inside the if would run the walk inside a condition.', 'Handling the top of a bottom-up walk.'),
      N(19, 'Checks whether the root is still unwatched.', 'No parent exists to place a camera for it.', 'Compares rootState with needs.', 'A dummy parent node with its own camera rule does the same.', 'Fixing up the root after a greedy walk.'),
      N(20, 'Adds a camera on the root.', 'It is the only node that can watch the root now.', 'cameras grows by one.', 'Placing it on a child instead would undo the work below.', 'Completing a greedy solution.'),
      N(22, 'Returns the number of cameras placed.', 'Every node is now watched.', 'cameras holds the count.', 'Returning the camera positions would need a list.', 'Reporting the result of a greedy walk.'),
    ],
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and makes a constant-time decision from its children\'s words. Only the call stack is kept, as deep as the tree height h.' },
  },
  teaching: {
    statement: 'A binary tree is given; every node holds the value 0, so only its shape matters. A camera placed on a node watches that node, its parent and its children. Return the smallest number of cameras that watches every node of the tree.',
    inputFormat: 'tree: zeros written level by level, with null for a missing child.',
    outputFormat: 'One whole number: the fewest cameras needed.',
    intuition: 'A leaf never needs its own camera: its parent watches the leaf and also its sibling and grandparent. Pushing every camera as high as it can go, decided from the bottom up, gives the fewest.',
    bruteForce: 'Try all 2^n camera plans as bit masks and keep the smallest one that watches every node: O(n² · 2^n) time.',
    optimal: 'A bottom-up greedy walk where each node reports needs, camera or covered, plus one camera for the root if it still needs one: O(n) time and O(h) stack. The three-state tree DP is the middle step: also O(n), but it reasons about every state instead of the single safe choice.',
    edgeCases: [
      'A single node: it needs one camera on itself.',
      'Two nodes: one camera on either watches both.',
      'A chain (every node has one child): one camera per three nodes, roughly, starting from the bottom.',
      'A root left unwatched after the walk needs its own camera.',
    ],
    mistakes: [
      'Putting cameras on leaves; their parents always cover more.',
      'Returning "needs" for a missing child, which forces needless cameras.',
      'Forgetting the root: after the walk it may still be unwatched.',
      'Allowing the root\'s unwatched state in the DP answer.',
    ],
    hints: [
      'Is there ever a reason to put a camera on a leaf rather than on its parent?',
      'What three situations can a node be in after its subtree is handled?',
      'After the walk finishes, which node might still be unwatched?',
    ],
    interview: 'Start with the leaf argument to justify the greedy, then define the three states clearly. Mention the DP with three states as the safer, provable route, and the greedy as the shorter one. Do not forget the root check. Recursion depth on a long chain is h; an explicit post-order stack removes it if asked.',
  },
  examples: [
    { name: 'Bushy tree', raw: { tree: '0, 0, 0, 0, 0, null, 0' }, why: 'Nodes 1 and 2 each have a leaf below; cameras on 1 and 2 watch everything, root included: 2 cameras.' },
    { name: 'Chain of five', raw: { tree: '0, 0, null, 0, null, 0, null, 0' }, why: 'A skewed tree: a camera on the second node from the bottom covers three nodes, and the root then needs one of its own: 2 cameras.' },
    { name: 'Single node', raw: { tree: '0' }, why: 'Nothing else can watch the root, so it needs a camera: 1.' },
    { name: 'Chain of three', raw: { tree: '0, 0, null, 0' }, why: 'One camera on the middle node watches all three; the root reports covered.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_NODES);
    const root: TreeNode = { val: 0, left: null, right: null };
    const all: TreeNode[] = [root];
    const line = rand() < 0.25;
    for (let k = 1; k < n; k++) {
      const open = line ? all.slice(-1) : all.filter((x) => x.left === null || x.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      const node: TreeNode = { val: 0, left: null, right: null };
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    return { tree: writeLevelTree(root) };
  },
});
