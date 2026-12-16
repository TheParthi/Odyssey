import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly root: number;
  readonly left: number[];
  readonly right: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns three YES/NO words: whether the tree is full, whether it is complete, and whether it is perfect',
  'root, left and right, where left[u] and right[u] are the children of node u (-1 for none)',
  'A plain function over the child tables; the tree is never rebuilt as objects.',
  'Checking a tree before using it as a heap or a fixed-size index layout, which only work on complete or perfect shapes.',
);

interface Shape {
  readonly h: number;
  readonly full: boolean;
  readonly complete: boolean;
  readonly perfect: boolean;
}

function shapeOf(u: number, left: number[], right: number[]): Shape {
  if (u === -1) return { h: -1, full: true, complete: true, perfect: true };
  const a = shapeOf(left[u] ?? -1, left, right);
  const b = shapeOf(right[u] ?? -1, left, right);
  const oneChild = (left[u] === -1) !== (right[u] === -1);
  const perfect = a.perfect && b.perfect && a.h === b.h;
  const complete = (a.perfect && b.complete && a.h === b.h) || (a.complete && b.perfect && a.h === b.h + 1);
  return { h: Math.max(a.h, b.h) + 1, full: a.full && b.full && !oneChild, complete, perfect };
}

function picture(v: Vars, input: In): Viz {
  const { left, right, root } = input;
  const n = left.length;
  const current = typeof v['u'] === 'number' && v['u'] >= 0 && v['u'] < n ? v['u'] : null;
  const order = nums(v['order']);
  const h = typeof v['h'] === 'number' ? v['h'] : 0;
  const stack = Array.isArray(v['stack']) ? (v['stack'] as unknown[]) : [];
  const waiting = stack.map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? e[0] : -1)).filter((x) => x >= 0);
  const output: number[][] = typeof v['maxPos'] === 'number' ? [[v['maxPos']]] : [];
  return {
    kind: 'tree',
    nodes: left.map((l, i) => ({ id: i, value: i, left: l === -1 ? null : l, right: (right[i] ?? -1) === -1 ? null : (right[i] ?? null) })),
    root: n === 0 ? null : root,
    current,
    visited: order.slice(0, h),
    queue: waiting.length > 0 ? waiting : order.slice(h),
    output,
  };
}

function parseTree(raw: Readonly<Record<string, string>>): Parsed<In> {
  const l = intList(raw['left'], 'left', { min: 0, max: MAX_N, lo: -1, hi: MAX_N - 1 });
  if (!l.ok) return l;
  const r = intList(raw['right'], 'right', { min: 0, max: MAX_N, lo: -1, hi: MAX_N - 1 });
  if (!r.ok) return r;
  const left = l.input;
  const right = r.input;
  const n = left.length;
  if (right.length !== n) return err('right', `right has ${S(right.length)} entries but left has ${S(n)}; both need one entry per node.`);
  const rt = intValue(raw['root'], 'root', -1, MAX_N - 1);
  if (!rt.ok) return rt;
  const root = rt.input;
  if (n === 0) return root === -1 ? { ok: true, input: { root, left, right } } : err('root', 'With no nodes the root must be -1.');
  if (root < 0 || root >= n) return err('root', `root must be a node id from 0 to ${S(n - 1)}.`);
  for (let i = 0; i < n; i++) {
    for (const [name, c] of [['left', left[i] ?? -1], ['right', right[i] ?? -1]] as const) {
      if (c >= n) return err(name, `Node ${S(i)}: child ${S(c)} is not -1 or a node id from 0 to ${S(n - 1)}.`);
    }
  }
  const seen = new Set<number>([root]);
  const todo: number[] = [root];
  while (todo.length > 0) {
    const u = todo.pop() ?? 0;
    for (const c of [left[u] ?? -1, right[u] ?? -1]) {
      if (c === -1) continue;
      if (seen.has(c)) return err('left', `Node ${S(c)} is reached twice from the root; each node needs exactly one parent and no loops.`);
      seen.add(c);
      todo.push(c);
    }
  }
  if (seen.size !== n) return err('left', `Only ${S(seen.size)} of the ${S(n)} nodes can be reached from root ${S(root)}; every node must hang below the root.`);
  return { ok: true, input: { root, left, right } };
}

const yes = (b: boolean): string => (b ? 'YES' : 'NO');

export const checkBinaryTreeShapes = problem<In, string>({
  id: 'check-binary-tree-shapes',
  title: 'Check Binary-Tree Shapes',
  source: restCredit(1475, 'Check Binary-Tree Shapes', [tufPage('check-binary-tree-shapes', 'Check Binary-Tree Shapes')]),
  family: 'tree',
  catalogueIds: ['t1475'],
  fields: [
    { name: 'root', label: 'Root', hint: 'The id of the root node, or -1 when the tree is empty.' },
    { name: 'left', label: 'Left children', hint: 'One entry per node, node 0 first: its left child id, or -1. Up to 8 nodes; leave empty for an empty tree.' },
    { name: 'right', label: 'Right children', hint: 'One entry per node, node 0 first: its right child id, or -1. Same length as the left list.' },
  ],
  limits: '0–8 nodes. (The original allows up to 200,000 nodes; the rules are the same: each child entry is -1 or a node id, the root is -1 only for an empty tree, and every node is reached from the root exactly once.)',
  parse: parseTree,
  oracle({ root, left, right }) {
    const s = shapeOf(left.length === 0 ? -1 : root, left, right);
    return [yes(s.full), yes(s.complete), yes(s.perfect)].join(' ');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Check each shape rule on its own',
    idea: 'Test the three definitions one by one. Full: every node has zero or two children. Perfect: full, and every leaf sits at the same depth (depths come from a level-order walk). Complete: in level order, list every child slot; once an empty slot appears, no real child may follow.',
    watch: ['n', 'full', 'u', 'depth', 'order', 'h', 'sameDepth', 'gap', 'complete', 'c', 'perfect'],
    listing: `function solve({ root, left, right }) {
  const n = left.length;
  let full = true;
  for (let u = 0; u < n; u++) {
    if ((left[u] === -1) !== (right[u] === -1)) {
      full = false;
    }
  }
  const depth = new Array(n).fill(0);
  const order = n === 0 ? [] : [root];
  for (let h = 0; h < order.length; h++) {
    const u = order[h];
    if (left[u] !== -1) {
      depth[left[u]] = depth[u] + 1;
      order.push(left[u]);
    }
    if (right[u] !== -1) {
      depth[right[u]] = depth[u] + 1;
      order.push(right[u]);
    }
  }
  let sameDepth = true;
  for (let u = 0; u < n; u++) {
    if (left[u] === -1 && right[u] === -1 && depth[u] !== depth[order[n - 1]]) {
      sameDepth = false;
    }
  }
  let gap = false;
  let complete = true;
  for (let h = 0; h < n; h++) {
    const u = order[h];
    for (const c of [left[u], right[u]]) {
      if (c === -1) {
        gap = true;
      } else if (gap) {
        complete = false;
      }
    }
  }
  const perfect = full && sameDepth;
  return [full, complete, perfect].map((ok) => (ok ? 'YES' : 'NO')).join(' ');
}`,
    notes: [
      header,
      N(2, 'Stores the number of nodes in n.', 'Every loop below runs over node ids 0 to n - 1.', 'The child tables have one entry per node, so their length is n.', 'Passing n separately (as the original does) gives the same number.', 'Reading a size from a parallel table.'),
      N(3, 'Assumes the tree is full until a node breaks the rule.', 'One node with exactly one child is enough to make it not full.', 'A flag starts true and can only be switched off.', 'Counting bad nodes would also work but is not needed.', 'An "all nodes satisfy" check.'),
      N(4, 'Visits every node id u.', 'The full rule is about each node separately, so order does not matter.', 'u runs from 0 to n - 1.', 'Walking from the root gives the same verdict but needs a queue.', 'Scanning a table of nodes.'),
      N(5, 'Checks whether node u has exactly one child.', 'A full tree has only nodes with zero or two children.', 'The two "is missing" tests differ exactly when one child is present.', 'Counting children and testing === 1 says the same thing.', 'An exclusive-or test on two conditions.'),
      N(6, 'Marks the tree as not full.', 'Node u has a single child.', 'The flag is switched off and stays off.', 'Returning early is impossible: the other answers are still needed.', 'Recording a counterexample.'),
      N(9, 'Makes a depth table, all zeros.', 'Perfect needs every leaf at the same depth, so depths must be known.', 'new Array(n).fill(0); the root keeps depth 0.', 'A recursive height check avoids the table but needs recursion.', 'Per-node data in a table.'),
      N(10, 'Starts the level-order list with the root, or empty for an empty tree.', 'order lists nodes level by level; it doubles as the queue.', 'Children are appended to it as their parents are read.', 'A separate queue and output list would hold the same thing.', 'A breadth-first walk with an array as the queue.'),
      N(11, 'Reads order one position h at a time, while it keeps growing.', 'Every node is appended once, so the loop visits each node once.', 'h is the read position; pushes add to the end.', 'Shifting from the front would cost O(n) per shift.', 'An array-backed queue with a read index.'),
      N(12, 'Takes the node u at read position h.', 'Its children get their depth from u\'s depth.', 'A plain read, u = order[h].', 'Using order[h] inline everywhere is harder to read.', 'Dequeuing in a breadth-first walk.'),
      N(13, 'Checks whether u has a left child.', 'Only real children get a depth and join the queue.', '-1 means no child.', 'Checking both children in one loop is equally fine.', 'Skipping missing children.'),
      N(14, 'Sets the left child\'s depth one more than u\'s.', 'A child is one level below its parent.', 'depth[child] = depth[u] + 1.', 'Storing depth in the queue as pairs also works.', 'Depth by breadth-first search.'),
      N(15, 'Appends the left child to the level-order list.', 'It will be read later, after the nodes already waiting.', 'push adds it at the end.', 'A stack would give depth-first order, which line 24 does not want.', 'Enqueuing a child.'),
      N(17, 'Checks whether u has a right child.', 'Only real children get a depth and join the queue.', '-1 means no child.', 'Left is handled first so level order stays left to right.', 'Skipping missing children.'),
      N(18, 'Sets the right child\'s depth one more than u\'s.', 'A child is one level below its parent.', 'depth[child] = depth[u] + 1.', 'Storing depth in the queue as pairs also works.', 'Depth by breadth-first search.'),
      N(19, 'Appends the right child to the level-order list.', 'Right after left keeps each level in left-to-right order.', 'push adds it at the end.', 'Appending right first would break the completeness check.', 'Enqueuing a child.'),
      N(22, 'Assumes all leaves share one depth until one does not.', 'A perfect tree needs every leaf on the bottom level.', 'A flag that can only be switched off.', 'Collecting leaf depths into a Set and checking its size also works.', 'An "all equal" check.'),
      N(23, 'Visits every node id u again.', 'Each leaf\'s depth must be compared with the deepest level.', 'u runs from 0 to n - 1.', 'Doing this inside the walk is possible but mixes two jobs.', 'Scanning a table of nodes.'),
      N(24, 'Checks for a leaf that is not on the deepest level.', 'The last node in level order sits on the deepest level, so its depth is the target.', 'A leaf has -1 on both sides; depth[order[n - 1]] is the bottom level.', 'Computing the maximum depth first is the same number.', 'Comparing against a known extreme.'),
      N(25, 'Marks the leaves as not all at the same depth.', 'This leaf is shallower than the bottom level.', 'The flag is switched off and stays off.', 'Breaking out early is fine too; the scan is short.', 'Recording a counterexample.'),
      N(28, 'Starts with no empty child slot seen yet.', 'In a complete tree, once a slot is empty every later slot is empty too.', 'gap turns true at the first missing child in level order.', 'Recording the index of the first gap works as well.', 'Tracking "has the filled part ended?".'),
      N(29, 'Assumes the tree is complete until a child appears after a gap.', 'A real child after an empty slot means a hole in the levels.', 'A flag that can only be switched off.', 'Comparing heap positions with n is another way (see the optimal).', 'An "all slots in order" check.'),
      N(30, 'Reads the nodes again in level order.', 'Completeness is about the order of the slots level by level.', 'h runs over order from 0 to n - 1.', 'Reading by node id would lose the level order.', 'Replaying a breadth-first order.'),
      N(31, 'Takes the node u at position h of the level order.', 'Its two child slots come next in the slot sequence.', 'A plain read, u = order[h].', 'Using order[h] inline is harder to read.', 'Reading the next node of a fixed order.'),
      N(32, 'Looks at u\'s left slot, then its right slot.', 'Slots must be read left to right to match the definition.', 'c takes left[u], then right[u].', 'Two copies of the same if block would work too.', 'Treating two fields uniformly.'),
      N(33, 'Checks whether this slot is empty.', 'The first empty slot marks where the filled part should end.', 'c === -1 means no child here.', 'Counting empty slots is not needed; only "seen one" matters.', 'Finding the end of a prefix.'),
      N(34, 'Remembers that an empty slot has appeared.', 'Every slot after it must also be empty.', 'gap = true and it stays true.', 'Storing the slot index would allow a better message.', 'Switching a phase flag.'),
      N(35, 'Checks for a real child after an empty slot.', 'That is exactly the hole that breaks completeness.', 'Runs only when c is a real child; the test is the gap flag.', 'Checking gap before reading c gives the same result.', 'Detecting a hole in a sequence.'),
      N(36, 'Marks the tree as not complete.', 'A child appeared after an empty slot.', 'The flag is switched off and stays off.', 'Returning early is impossible: other answers are still needed.', 'Recording a counterexample.'),
      N(40, 'Decides perfect: full, with every leaf at the same depth.', 'That is the definition of a perfect tree.', 'Both flags must be true.', 'Checking n + 1 is a power of two plus completeness also works.', 'Combining two checks.'),
      N(41, 'Returns the three answers as YES/NO words in the order full, complete, perfect.', 'The required output is one string of three words.', 'map turns each flag into a word; join adds single spaces.', 'Building the string by hand with + works too.', 'Formatting boolean results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'A few separate passes over the n nodes; the depth table and the level-order list take n slots each.' },
  },
  optimal: {
    name: 'One walk with heap positions',
    idea: 'Number the root 1 and give a child of position p the position 2p (left) or 2p + 1 (right), as in an array heap. The tree is complete exactly when the largest position equals n, and then it is perfect exactly when n + 1 is a power of two. Fullness is checked on the same walk. Positions above n are capped at n + 1 so they never grow huge on a long chain.',
    watch: ['n', 'full', 'maxPos', 'stack', 'u', 'p', 'complete', 'perfect'],
    listing: `function solve({ root, left, right }) {
  const n = left.length;
  let full = true;
  let maxPos = 0;
  const stack = n === 0 ? [] : [[root, 1]];
  while (stack.length > 0) {
    const [u, p] = stack.pop();
    maxPos = Math.max(maxPos, p);
    if ((left[u] === -1) !== (right[u] === -1)) {
      full = false;
    }
    if (left[u] !== -1) {
      stack.push([left[u], Math.min(2 * p, n + 1)]);
    }
    if (right[u] !== -1) {
      stack.push([right[u], Math.min(2 * p + 1, n + 1)]);
    }
  }
  const complete = maxPos === n;
  const perfect = complete && (n & (n + 1)) === 0;
  return [full, complete, perfect].map((ok) => (ok ? 'YES' : 'NO')).join(' ');
}`,
    notes: [
      header,
      N(2, 'Stores the number of nodes in n.', 'Positions are compared with n to decide completeness.', 'The child tables have one entry per node.', 'Passing n separately gives the same number.', 'Reading a size from a parallel table.'),
      N(3, 'Assumes the tree is full until a node breaks the rule.', 'One single-child node is enough to make it not full.', 'A flag that can only be switched off.', 'A separate pass works, but this walk visits every node anyway.', 'An "all nodes satisfy" check.'),
      N(4, 'Starts the largest position seen at 0.', 'An empty tree has no positions, and 0 = n is then complete.', 'Each visited node may raise it.', 'Collecting all positions in a list costs O(n) memory for nothing.', 'A running maximum.'),
      N(5, 'Puts the root on the stack with position 1, or nothing for an empty tree.', 'Heap numbering starts at 1 so the children are 2p and 2p + 1.', 'Each stack entry is a pair [node, position].', 'Numbering from 0 needs 2p + 1 and 2p + 2 instead.', 'Carrying extra data with each node in a walk.'),
      N(6, 'Keeps going while nodes are waiting.', 'Every node is pushed once, by its parent, so each is visited once.', 'The stack empties when the whole tree has been seen.', 'A queue works too; the order of visits does not matter here.', 'An iterative tree walk.'),
      N(7, 'Takes a node u and its position p off the stack.', 'Its position and children are examined next.', 'Array destructuring splits the pair.', 'Two parallel stacks would work but are clumsier.', 'Popping from an explicit stack.'),
      N(8, 'Raises maxPos if this position is larger.', 'n distinct positions fill 1..n exactly when the largest is n.', 'Math.max with the running value.', 'Checking p > n and failing at once is the same rule.', 'Tracking an extreme value.'),
      N(9, 'Checks whether node u has exactly one child.', 'Such a node makes the tree not full.', 'The two "is missing" tests differ exactly when one child exists.', 'Counting children and testing === 1 says the same.', 'An exclusive-or test on two conditions.'),
      N(10, 'Marks the tree as not full.', 'Node u has a single child.', 'The flag stays off from here on.', 'Returning early would lose the other two answers.', 'Recording a counterexample.'),
      N(12, 'Checks whether u has a left child.', 'Only real children are pushed.', '-1 means no child.', 'Pushing -1 and skipping it on pop costs extra steps.', 'Skipping missing children.'),
      N(13, 'Pushes the left child with position 2p, capped at n + 1.', 'A left child sits at 2p in heap numbering; anything above n already means "not complete".', 'Math.min stops positions from doubling into huge numbers on a deep chain.', 'Without the cap a 200,000-long chain would need 2^200000.', 'Heap indexing with an overflow guard.'),
      N(15, 'Checks whether u has a right child.', 'Only real children are pushed.', '-1 means no child.', 'Handling both children in a small loop is equivalent.', 'Skipping missing children.'),
      N(16, 'Pushes the right child with position 2p + 1, capped at n + 1.', 'A right child sits at 2p + 1 in heap numbering.', 'The same cap as on line 13.', 'Without the cap positions can exceed safe integers.', 'Heap indexing with an overflow guard.'),
      N(19, 'Decides complete: the largest position equals n.', 'Positions are distinct, so n of them fit in 1..n only with no gaps.', 'A single comparison.', 'A level-order gap check is the other common test.', 'Counting argument on heap positions.'),
      N(20, 'Decides perfect: complete with n + 1 a power of two.', 'A complete tree with 1, 3, 7, 15 ... nodes has every level full.', 'n & (n + 1) is 0 exactly when n + 1 is a power of two.', 'Comparing every leaf depth is the longer route.', 'A bit trick for powers of two.'),
      N(21, 'Returns the three answers as YES/NO words in the order full, complete, perfect.', 'The required output is one string of three words.', 'map turns each flag into a word; join adds single spaces.', 'Building the string by hand with + works too.', 'Formatting boolean results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is pushed and popped once; the stack can hold up to O(n) pairs on a wide or long tree.' },
  },
  teaching: {
    statement: 'A binary tree has n nodes with ids 0 to n - 1. For each node u you are told its left child and its right child (-1 when missing), plus the id of the root. Decide three things: is the tree full (every node has zero or two children), is it complete (every level is filled except possibly the last, whose nodes are packed to the left), and is it perfect (full, with all leaves on the same level)? An empty tree counts as all three.',
    inputFormat: 'root: the root id, or -1 for an empty tree. left, right: one child id or -1 per node, node 0 first.',
    outputFormat: 'Three words separated by spaces, each YES or NO, in the order full, complete, perfect.',
    intuition: 'Lay the tree out like an array heap: root at 1, children of p at 2p and 2p + 1. A complete tree uses exactly positions 1 to n, so it is complete precisely when the biggest position is n. A perfect tree is a complete tree whose last level is also full, which happens exactly when n is one less than a power of two.',
    bruteForce: 'Check each definition separately: count children per node for full, compare leaf depths from a level-order walk for perfect, and scan child slots in level order for a real child after an empty one for complete. Still O(n), but three passes and two tables.',
    optimal: 'One walk carrying heap positions: fullness per node, the maximum position for completeness, and a power-of-two test for perfect. O(n) time, O(n) stack.',
    edgeCases: ['Empty tree (n = 0, root = -1): YES YES YES.', 'A single node: YES YES YES.', 'Root with only a left child: complete but neither full nor perfect.', 'Root with only a right child: none of the three.', 'Full but not complete: a right subtree deeper than the left one.', 'Very long chains (n up to 200,000): heap positions would overflow without a cap, and recursion would overflow the call stack.'],
    mistakes: ['Treating full and perfect as the same: a full tree can have leaves on different levels.', 'Checking completeness level by level but forgetting that a missing left child with a present right child is already a hole.', 'Letting heap positions double without a cap on a long chain.'],
    hints: ['If you numbered the nodes like an array heap, which numbers would a complete tree use?', 'Which node counts can a perfect tree have?'],
    interview: 'Define the three shapes first; mixing them up is the usual slip. Then give the one-pass heap-position method and mention the cap at n + 1 and an explicit stack, since n can be 200,000.',
  },
  examples: [
    { name: 'Perfect, ids shuffled', raw: { root: '3', left: '-1, 0, -1, 1, -1, -1, 2', right: '-1, 4, -1, 6, -1, -1, 5' }, why: 'Seven nodes, every inner node has two children and all leaves are on level 2, even though the ids are not in level order: YES YES YES.' },
    { name: 'Only a left child', raw: { root: '0', left: '1, -1', right: '-1, -1' }, why: 'The root has a single (left) child: complete, but not full and not perfect.' },
    { name: 'Full but not complete', raw: { root: '0', left: '1, -1, 3, -1, -1', right: '2, -1, 4, -1, -1' }, why: 'Every node has 0 or 2 children, but the left leaf sits higher than the leaves under the right child, so the slots have a hole: YES NO NO.' },
    { name: 'Only a right child', raw: { root: '0', left: '-1, -1', right: '1, -1' }, why: 'A missing left child before a present right child: none of the three hold.' },
    { name: 'Empty tree', raw: { root: '-1', left: '', right: '' }, why: 'n = 0: by definition the empty tree is full, complete and perfect.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, rand() < 0.2 ? 2 : MAX_N);
    const perm = Array.from({ length: n }, (_, i): number => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = perm[i] ?? 0;
      perm[i] = perm[j] ?? 0;
      perm[j] = t;
    }
    const left: number[] = new Array<number>(n).fill(-1);
    const right: number[] = new Array<number>(n).fill(-1);
    const mode = randInt(rand, 0, 2);
    if (mode === 0) {
      for (let k = 1; k < n; k++) {
        const par = perm[(k - 1) >> 1] ?? 0;
        if (k % 2 === 1) left[par] = perm[k] ?? 0;
        else right[par] = perm[k] ?? 0;
      }
    } else {
      let k = 1;
      while (k < n) {
        const placed = perm.slice(0, k);
        if (mode === 2 && k + 1 < n) {
          const leaves = placed.filter((u) => left[u] === -1 && right[u] === -1);
          const u = leaves[randInt(rand, 0, leaves.length - 1)] ?? 0;
          left[u] = perm[k] ?? 0;
          right[u] = perm[k + 1] ?? 0;
          k += 2;
        } else {
          const open = placed.flatMap((u): Array<[number, boolean]> => [...(left[u] === -1 ? [[u, true] as [number, boolean]] : []), ...(right[u] === -1 ? [[u, false] as [number, boolean]] : [])]);
          const [u, isLeft] = open[randInt(rand, 0, open.length - 1)] ?? [0, true];
          if (isLeft) left[u] = perm[k] ?? 0;
          else right[u] = perm[k] ?? 0;
          k += 1;
        }
      }
    }
    return { root: S(n === 0 ? -1 : (perm[0] ?? 0)), left: left.join(', '), right: right.join(', ') };
  },
});
