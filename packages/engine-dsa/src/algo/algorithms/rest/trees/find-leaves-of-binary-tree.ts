import type { Parsed, Viz } from '../../../types.js';
import { err } from '../../../inputs.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position, used only by the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): { root: Node | null; shape: Shape[] } {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const out = Array.isArray(v['out']) ? v['out'].map(nums) : [];
  const round = nums(v['round']);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: round.length > 0 ? [...out, round] : out,
  };
}

const header = solveNote(
  'returns the groups of values you get by plucking all the leaves of the tree, again and again, until it is empty',
  'root (the tree\'s top node)',
  'A plain function is enough; the nodes are plain objects with val, left and right.',
  'Peeling a dependency tree layer by layer: what can be built first, what next, and so on.',
);

export const findLeavesOfBinaryTree = problem<In, number[][]>({
  id: 'find-leaves-of-binary-tree',
  title: 'Find Leaves of Binary Tree',
  source: restCredit(351, 'Find Leaves of Binary Tree', [
    tufPage('find-leaves-of-binary-tree', 'Find Leaves of Binary Tree'),
    doocs(366, 'Find Leaves of Binary Tree'),
    leetcode('find-leaves-of-binary-tree', 366, 'Find Leaves of Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0351'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 8, -3, 5, 0, 2. 1 to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows up to 100 nodes with values -100 to 100; nine keep every round of plucking visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { root, shape } = build(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root, shape } };
  },
  oracle({ shape }) {
    const height = new Map<number, number>();
    for (let id = shape.length - 1; id >= 0; id--) {
      const s = shape[id];
      if (s === undefined) continue;
      const l = s.left === null ? -1 : (height.get(s.left) ?? -1);
      const r = s.right === null ? -1 : (height.get(s.right) ?? -1);
      height.set(id, Math.max(l, r) + 1);
    }
    const pre: number[] = [];
    const visit = (id: number | null): void => {
      if (id === null) return;
      pre.push(id);
      const s = shape[id];
      visit(s === undefined ? null : s.left);
      visit(s === undefined ? null : s.right);
    };
    visit(0);
    const top = height.get(0) ?? 0;
    return Array.from({ length: top + 1 }, (_, h) => pre.filter((id) => height.get(id) === h).map((id) => shape[id]?.value ?? 0));
  },
  format: (o) => `[${o.map((c) => `[${c.join(', ')}]`).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Really pluck the leaves, round after round',
    idea: 'Do what the statement says. Each round, walk what is left of the tree, collect every node whose children are all gone, and mark it gone. Repeat until the root itself is gone. Each round walks the remaining tree again, so a tall tree costs about n × h.',
    watch: ['node.id', 'node.val', 'left', 'right', 'stack.length', 'round', 'gone.size', 'out'],
    listing: `function solve({ root }) {
  const out = [];
  const gone = new Set();
  let round = [];
  let stack = [];
  let node = null;
  let left = false;
  let right = false;
  while (!gone.has(root)) {
    round = [];
    stack = [root];
    while (stack.length > 0) {
      node = stack.pop();
      left = node.left !== null && !gone.has(node.left);
      right = node.right !== null && !gone.has(node.right);
      if (!left && !right) {
        gone.add(node);
        round.push(node.val);
      }
      if (right) {
        stack.push(node.right);
      }
      if (left) {
        stack.push(node.left);
      }
    }
    out.push(round);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the list of rounds.', 'Each round of plucked leaves becomes one group of the answer.', 'An empty array; one group is added per round.', 'Counting rounds without storing them would lose the values.', 'Recording the result of a repeated process.'),
      N(3, 'Creates the set of nodes already plucked.', 'Marking nodes gone, instead of cutting links, leaves the input tree untouched.', 'A Set of node objects; identity matters, values may repeat.', 'Setting parent links to null would also work but changes the tree.', 'Soft deletion with a visited set.'),
      N(4, 'Declares round, the leaves of the current round.', 'Declared before the loop so the panel can show it between rounds.', 'Reset to an empty list at the start of each round.', 'A const inside the loop would vanish from view between passes.', 'Per-round accumulators.'),
      N(5, 'Declares the stack for each round\'s walk.', 'Each round walks the remaining tree with an explicit stack.', 'Reset to hold just the root at the start of each round.', 'Recursion would do the same walk with the call stack.', 'Iterative depth-first search.'),
      N(6, 'Declares node, the node being looked at.', 'Declared once so it stays visible across passes.', 'Filled by every pop from the stack.', 'A const inside the loop would hide it between passes.', 'Loop variables shown across passes.'),
      N(7, 'Declares left, "a left child is still there".', 'A node is a leaf of this round only when no child remains.', 'Recomputed for each node.', 'Testing inline in the if would repeat the work for the push below.', 'Naming a fact that two tests use.'),
      N(8, 'Declares right, "a right child is still there".', 'The mirror of left, for the right child.', 'Recomputed for each node.', 'One combined flag would not tell which child to push.', 'Naming a fact that two tests use.'),
      N(9, 'Runs rounds until the root has been plucked.', 'The root is always the last node to go, so its removal means the tree is empty.', 'gone.has(root) is checked before every round.', 'Counting remaining nodes would work as well.', 'Repeating a process until a goal state.'),
      N(10, 'Starts an empty list for this round.', 'This round\'s leaves are gathered separately from earlier rounds.', 'A fresh array each round.', 'Clearing the old array would also clear the copy already in out.', 'Per-round accumulators.'),
      N(11, 'Starts this round\'s walk at the root.', 'The remaining tree always still hangs from the root.', 'The stack holds just the root.', 'Starting from last round\'s parents would be faster but needs parent links.', 'Restarting a traversal.'),
      N(12, 'Walks while nodes wait on the stack.', 'Every remaining node is looked at once per round.', 'The stack shrinks by one and grows by the remaining children.', 'A queue would visit in level order and change the leaf order.', 'The loop of an iterative preorder.'),
      N(13, 'Takes the next node off the stack.', 'Last in, first out gives preorder: left parts before right parts.', 'pop removes the last element.', 'shift would give level order instead.', 'Iterative depth-first search.'),
      N(14, 'Checks whether a left child remains.', 'A plucked child no longer counts.', 'The child must exist and not be in gone.', 'Checking only for null would ignore earlier rounds.', 'Reading a tree with soft-deleted nodes.'),
      N(15, 'Checks whether a right child remains.', 'Same rule as for the left child.', 'The child must exist and not be in gone.', 'Checking only for null would ignore earlier rounds.', 'Reading a tree with soft-deleted nodes.'),
      N(16, 'Checks whether the node is a leaf of the remaining tree.', 'Nodes with no remaining children are plucked in this round.', 'Neither flag is set.', 'Comparing with the original leaves would only work in round one.', 'Finding the current leaves.'),
      N(17, 'Marks the node as plucked.', 'Its parent was looked at earlier in this walk, so the parent still counted it this round.', 'gone.add records the node object.', 'Waiting until the round ends to mark it gives the same result here.', 'Soft deletion while walking a tree.'),
      N(18, 'Adds the value to this round\'s group.', 'Leaves are met from left to right, the order the answer lists them in.', 'push appends to round.', 'Pushing node ids would need a lookup to print values.', 'Collecting a group in order.'),
      N(20, 'Checks whether the right child should be walked.', 'Only remaining children can hold leaves for this round.', 'Uses the flag from line 15.', 'Walking gone nodes would pluck them again.', 'Pruning a walk to the parts still present.'),
      N(21, 'Pushes the right child first.', 'Pushed first, it comes out after the left child.', 'push onto the stack.', 'Pushing left first would list leaves from right to left.', 'Left-before-right order with a stack.'),
      N(23, 'Checks whether the left child should be walked.', 'Only remaining children can hold leaves for this round.', 'Uses the flag from line 14.', 'Walking gone nodes would pluck them again.', 'Pruning a walk to the parts still present.'),
      N(24, 'Pushes the left child last so it is walked next.', 'The left part of the tree comes first in the answer.', 'push onto the top of the stack.', 'Recursion would do this ordering for free.', 'Iterative preorder.'),
      N(27, 'Adds this round\'s leaves to the answer.', 'The round is complete: every current leaf has been plucked.', 'push appends the round\'s list.', 'Appending each leaf straight into out would mix rounds.', 'Closing a round.'),
      N(29, 'Returns all the rounds.', 'The root has gone, so the tree is empty.', 'out lists rounds from first to last.', 'Returning only the count of rounds would answer the tree\'s height + 1.', 'Returning a grouped result.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'There are h + 1 rounds (h is the height) and each walks up to n remaining nodes. The set, the stack and the answer hold up to n entries.' },
  },
  optimal: {
    name: 'Group nodes by height in one walk',
    idea: 'A node is plucked in round h exactly when its height is h, where a leaf has height 0 and any other node is one more than its taller child. One postorder walk computes every height and drops each value into group h. Children finish before their parent, so group h always exists by the time it is needed.',
    watch: ['node.id', 'node.val', 'h', 'out'],
    listing: `function solve({ root }) {
  const out = [];
  function height(node) {
    if (node === null) {
      return -1;
    }
    const h = Math.max(height(node.left), height(node.right)) + 1;
    if (h === out.length) {
      out.push([]);
    }
    out[h].push(node.val);
    return h;
  }
  height(root);
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the list of groups, one per height.', 'Group h holds the values plucked in round h + 1.', 'An empty array; groups are added as new heights appear.', 'A map from height to list works too, but heights are 0, 1, 2… so an array fits.', 'Bucketing by a small integer key.'),
      N(3, 'Declares height, which returns the height of a subtree and files its nodes.', 'The round in which a node is plucked equals its height.', 'A postorder recursion: children first, then the node.', 'Computing depth from the root would group by distance from the top, which is wrong.', 'Computing a bottom-up property of every node.'),
      N(4, 'Checks for a missing child.', 'A missing child has no height of its own.', 'A strict comparison with null.', 'Testing children before the calls would add two checks per node.', 'The base case of a tree recursion.'),
      N(5, 'Returns -1 for a missing child.', 'Then a leaf gets max(-1, -1) + 1 = 0, the first group.', 'A bare number returned up.', 'Returning 0 would make leaves height 1 and shift every group.', 'Choosing a base value so the formula works.'),
      N(7, 'Computes this node\'s height from its children\'s heights.', 'A node can only be plucked one round after its last child goes.', 'Both children are walked first; the larger height plus one is taken.', 'Using the smaller child would pluck a node while a child still hangs below it.', 'Postorder recursion that combines child results.'),
      N(8, 'Checks whether this is the first node of a new height.', 'Group h must exist before a value is put into it.', 'h can only equal out.length, never exceed it, because a child of height h - 1 was filed already.', 'Filling empty groups up to h in a loop is unnecessary for that reason.', 'Growing a list of buckets on demand.'),
      N(9, 'Opens the group for this height.', 'This node is the first one met with this height.', 'push adds an empty array at index h.', 'Pre-sizing would need the tree\'s height first.', 'Growing a list of buckets on demand.'),
      N(11, 'Files the value under its height.', 'Nodes of equal height are met left to right, the order the answer lists them in.', 'out[h] is the group; push appends.', 'Sorting groups afterwards is not needed.', 'Bucketing during a walk.'),
      N(12, 'Returns the height to the parent.', 'The parent needs both children\'s heights to find its own.', 'h goes back up the recursion.', 'Storing heights in a map instead would need a second pass.', 'Returning a value from a postorder recursion.'),
      N(14, 'Walks the whole tree from the root.', 'Every node is filed during this one walk.', 'The return value (the root\'s height) is not needed here.', 'Calling it once per round would repeat the brute force.', 'Starting a recursion for its side effects.'),
      N(15, 'Returns the groups.', 'Group h lists the leaves plucked in round h + 1.', 'out is returned as it is.', 'Reversing it would list the root first, which is the wrong order.', 'Returning bucketed output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work. The answer holds n values and the recursion is as deep as the tree, up to n for a chain.' },
  },
  teaching: {
    statement: 'Take a binary tree and pluck all of its leaves at once, writing their values down from left to right as one group. The tree now has new leaves; pluck those as the next group. Keep going until the tree is empty and return the groups in the order they were plucked.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 8, -3, 5, 0, 2. At least one node. Each node also carries its position number (id) for the picture.',
    outputFormat: 'A list of groups, first round first; each group lists the values plucked in that round from left to right.',
    intuition: 'A node falls off in the round after its last child falls off. Leaves go in round 1, their parents when every child is gone… so the round is just the node\'s height plus one, where height is measured from the bottom. Group nodes by height and the simulation is no longer needed.',
    bruteForce: 'Simulate: each round, walk the remaining tree, pluck nodes with no remaining children, repeat until the root goes. About n × h work.',
    optimal: 'One postorder walk that computes each node\'s height (leaf = 0, otherwise 1 + taller child) and appends the value to group[height]: O(n).',
    edgeCases: [
      'A single node → one group holding the root.',
      'A chain → every round plucks one node, from the bottom up.',
      'A node with one tall child and one short child waits for the tall one.',
      'Values may repeat or be negative; groups list values, not node identities.',
    ],
    mistakes: [
      'Grouping by depth (distance from the root) instead of height (distance to the deepest leaf below).',
      'Taking the shorter child\'s height, which plucks a node while it still has a child.',
      'Cutting links in the input tree when the caller still needs it.',
      'Listing leaves of a round right to left by pushing the left child first on a stack.',
    ],
    hints: [
      'In which round does a leaf go? Its parent? A node with one deep subtree?',
      'Is there a number you can compute for every node, bottom-up, that equals its round?',
    ],
    interview: 'Clarify that the order inside a group is left to right. Describe the simulation briefly, then show the height insight: one postorder walk, O(n) time. Mention it is the same idea as peeling a DAG by topological layers.',
  },
  examples: [
    { name: 'Uneven branches', raw: { tree: '8, -3, 5, 0, 2, null, 7, null, null, 2' }, why: 'The leaves 0, 2 and 7 go first; -3 has to wait for its deeper child, so 5 goes with the lower 2: [[0, 2, 7], [2, 5], [-3], [8]].' },
    { name: 'Single node', raw: { tree: '6' }, why: 'The smallest tree: one round, one value.' },
    { name: 'Chain of equal values', raw: { tree: '1, 1, null, 1' }, why: 'A skewed tree with repeated values: one node per round, bottom first.' },
    { name: 'Full tree', raw: { tree: '4, 9, 9, 1, 2, 3, 5' }, why: 'Every leaf is at the same depth, so the rounds match the levels from the bottom.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, 1, MAX_NODES) };
  },
});
