import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  readonly root: Node | null;
  readonly target: number;
  readonly shape: ReadonlyArray<Shape>;
}

type Out = [Level, Level];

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

/** True when the inorder walk of the shape is strictly increasing. */
function isBst(shape: ReadonlyArray<Shape>): boolean {
  const seq: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const s = shape[id];
    if (s === undefined) return;
    walk(s.left);
    seq.push(s.value);
    walk(s.right);
  };
  walk(shape.length === 0 ? null : 0);
  return seq.every((x, i) => i === 0 || (seq[i - 1] ?? x) < x);
}

/** A random BST of distinct values as level-order text: random insertion orders, sometimes sorted (a chain). */
function randomBst(rand: () => number, min: number, max: number, hi: number): string {
  const n = randInt(rand, min, max);
  const pool = Array.from({ length: hi + 1 }, (_, i) => i);
  const vals: number[] = [];
  for (let k = 0; k < n && pool.length > 0; k++) vals.push(pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0);
  const shape = rand();
  if (shape < 0.15) vals.sort((a, b) => a - b);
  else if (shape < 0.3) vals.sort((a, b) => b - a);
  let root: TreeNode | null = null;
  for (const v of vals) {
    const node: TreeNode = { val: v, left: null, right: null };
    if (root === null) {
      root = node;
      continue;
    }
    let cur: TreeNode = root;
    for (;;) {
      const side = v < cur.val ? 'left' : 'right';
      const next: TreeNode | null = cur[side];
      if (next === null) {
        cur[side] = node;
        break;
      }
      cur = next;
    }
  }
  return writeLevelTree(root);
}

const levelText = (t: Level): string => `[${t.map((v) => (v === null ? 'null' : S(v))).join(', ')}]`;

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: out.length > 0 ? [out] : [],
  };
}

const header = solveNote(
  'splits the BST at target into a tree of values up to target and a tree of values above it, and returns both written level by level',
  'root (the top node of a BST with distinct values) and target',
  'A plain function; the helpers inside it do the splitting and the writing out.',
  'Cutting an ordered collection in two at a key, as a treap or rope split does.',
);

const levelsNotes = (at: number) => [
  N(at, 'Declares levels, which writes a tree out level by level.', 'The answer is two trees given as plain value lists, not node objects.', 'A breadth-first walk records each slot, with null for a missing child.', 'Returning the node objects would hand back linked structures instead of data.', 'Turning a tree into its level-order text form.'),
  N(at + 1, 'Starts the empty list out for the written values.', 'Each slot met in the walk adds one entry.', 'A plain array filled by push.', 'A string built by concatenation would need parsing again.', 'Collecting a serialisation.'),
  N(at + 2, 'Starts the queue with the tree\'s top node.', 'Level order means a first-in, first-out walk.', 'An array used with push and shift; it may start with null.', 'A recursive walk would visit nodes in depth order instead.', 'Starting a breadth-first walk.'),
  N(at + 3, 'Keeps going while any slot is waiting.', 'Every slot, filled or empty, is written once.', 'Each pass removes one slot and may add two.', 'Counting nodes in advance would not cover the null slots.', 'The loop of a breadth-first walk.'),
  N(at + 4, 'Takes the next slot from the front of the queue.', 'That slot is the next one in level order.', 'shift removes and returns the first element.', 'An index pointer avoids shifting; nine nodes do not need it.', 'Breadth-first traversal.'),
  N(at + 5, 'Writes the slot\'s value, or null for an empty slot.', 'The level form marks a missing child with null.', 'A conditional expression picks between null and cur.val.', 'Skipping nulls would make the shape impossible to rebuild.', 'Serialising a tree with gaps.'),
  N(at + 6, 'Checks whether the slot holds a real node.', 'Only real nodes have children to queue.', 'A strict comparison with null.', 'Queuing children of null would crash on the property read.', 'Guarding a property access.'),
  N(at + 7, 'Queues both children, empty ones included.', 'Their slots must appear in the output, even as null.', 'push with two arguments adds both at the back.', 'Queuing only real children would lose the null markers.', 'Breadth-first traversal that keeps gaps.'),
  N(at + 10, 'Checks for a null at the end of the list.', 'Trailing nulls carry no information and are dropped.', 'Looks at the last entry while the list is not empty.', 'Keeping them would make two equal trees print differently.', 'Canonical form of a level-order list.'),
  N(at + 11, 'Drops the trailing null.', 'The written form ends at the last real node.', 'pop removes the last entry.', 'slice with a computed end would do it in one step.', 'Trimming a serialisation.'),
  N(at + 13, 'Returns the level-order list of the tree.', 'The caller places it in the answer pair.', 'An empty tree gives an empty list.', 'Returning a string would make the caller split it again.', 'Finishing a serialisation.'),
];

const bruteApproach = {
  name: 'Rebuild both trees by inserting values',
  idea: 'Walk the original tree in level order and insert each value into one of two new BSTs: the small one when the value is at most target, the big one otherwise. Parents come before children in level order, so each new tree keeps the original ancestor links. Every insert walks down a new tree, so the work is up to n × height.',
  watch: ['node.id', 'node.val', 'val', 'top.val', 'small.val', 'big.val', 'cur.val', 'out'],
  listing: `function solve({ root, target }) {
  class TreeNode {
    constructor(val) {
      this.val = val;
      this.left = null;
      this.right = null;
    }
  }
  function insert(top, val) {
    if (top === null) {
      return new TreeNode(val);
    }
    if (val < top.val) {
      top.left = insert(top.left, val);
    } else {
      top.right = insert(top.right, val);
    }
    return top;
  }
  function levels(top) {
    const out = [];
    const queue = [top];
    while (queue.length > 0) {
      const cur = queue.shift();
      out.push(cur === null ? null : cur.val);
      if (cur !== null) {
        queue.push(cur.left, cur.right);
      }
    }
    while (out.length > 0 && out[out.length - 1] === null) {
      out.pop();
    }
    return out;
  }
  let small = null;
  let big = null;
  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (node.val <= target) {
      small = insert(small, node.val);
    } else {
      big = insert(big, node.val);
    }
    if (node.left !== null) {
      queue.push(node.left);
    }
    if (node.right !== null) {
      queue.push(node.right);
    }
  }
  return [levels(small), levels(big)];
}`,
  notes: [
    header,
    N(2, 'Declares the TreeNode class for the nodes of the two new trees.', 'This version builds fresh trees instead of reusing the old nodes.', 'The class body holds only the constructor; fields are set there.', 'Plain object literals would work too; a class names the shape.', 'Any code that creates tree nodes.'),
    N(3, 'Runs when a new node is created, with its value.', 'Every inserted value needs its own node.', 'new TreeNode(val) calls it once per node.', 'A factory function returning an object is the same idea.', 'Constructing a data record.'),
    N(4, 'Stores the node\'s value.', 'The value decides where later values go.', 'An assignment to a field of this.', 'Freezing the value is not needed here.', 'Initialising object fields.'),
    N(5, 'Starts with no left child.', 'A new node is always a leaf.', 'null marks the empty slot.', 'undefined would also mean empty but null matches the input form.', 'Initialising a tree node.'),
    N(6, 'Starts with no right child.', 'A new node is always a leaf.', 'null marks the empty slot.', 'Setting both in one line is not allowed by the one-statement rule.', 'Initialising a tree node.'),
    N(9, 'Declares insert, which adds val below top and returns the new top.', 'Each value must land where the BST order says.', 'A recursion that goes left or right by comparison.', 'A loop with a parent pointer works too; recursion is shorter.', 'Inserting into a binary search tree.'),
    N(10, 'Checks for an empty spot.', 'An empty spot is where the value belongs.', 'A strict comparison with null.', 'Checking the child before recursing needs the test twice.', 'The base case of a BST insert.'),
    N(11, 'Creates the node for val and hands it back as this subtree\'s top.', 'The caller links it into its child slot.', 'new TreeNode(val) makes a leaf.', 'Linking inside the callee would need the parent passed in.', 'Placing a new leaf.'),
    N(13, 'Checks whether val belongs on the left of top.', 'Smaller values go left in a BST.', 'A single comparison of numbers.', 'Values are distinct, so equality never happens.', 'Choosing a side in a BST.'),
    N(14, 'Inserts into the left subtree and keeps its new top.', 'The left slot may change from null to the new leaf.', 'The returned top is stored back in top.left.', 'Assigning only when null would need a second branch.', 'Recursive BST insert.'),
    N(16, 'Inserts into the right subtree and keeps its new top.', 'Larger values go right in a BST.', 'The returned top is stored back in top.right.', 'The mirror of the left branch.', 'Recursive BST insert.'),
    N(18, 'Returns top, unchanged as the top of this subtree.', 'Only an empty spot gets a new top; others keep theirs.', 'The same node goes back to the caller.', 'Returning nothing would force a separate root update.', 'Returning the root from a recursive insert.'),
    ...levelsNotes(20),
    N(35, 'Starts the small tree as empty.', 'Values up to target will be inserted into it.', 'null means no node yet.', 'Starting with a dummy node would need removing later.', 'Building a tree from nothing.'),
    N(36, 'Starts the big tree as empty.', 'Values above target will be inserted into it.', 'null means no node yet.', 'A dummy root is again unnecessary.', 'Building a tree from nothing.'),
    N(37, 'Starts a queue with the original root.', 'Level order puts every parent before its children.', 'A plain array used with push and shift.', 'Preorder also keeps parents first and works the same.', 'Starting a breadth-first walk.'),
    N(38, 'Keeps going while original nodes wait.', 'Every value must go into one of the two trees.', 'One node leaves the queue per pass.', 'An inorder walk would insert sorted values and build chains.', 'The loop of a breadth-first walk.'),
    N(39, 'Takes the next original node.', 'Its value is inserted on this pass.', 'shift removes the first element.', 'An index pointer would avoid the shifting cost.', 'Breadth-first traversal.'),
    N(40, 'Checks whether the value belongs to the small part.', 'The small part takes every value up to and including target.', 'A single comparison with target.', 'Using < would send a value equal to target to the wrong side.', 'Partitioning by a key.'),
    N(41, 'Inserts the value into the small tree.', 'Its ancestors from the original tree are already there.', 'insert returns the (possibly new) top, kept in small.', 'Inserting without keeping the return loses the first node.', 'Rebuilding a tree by insertion.'),
    N(43, 'Inserts the value into the big tree.', 'Values above target belong there.', 'insert returns the (possibly new) top, kept in big.', 'The mirror of the small branch.', 'Rebuilding a tree by insertion.'),
    N(45, 'Checks for a left child in the original tree.', 'It must be inserted too.', 'A null test on node.left.', 'Queuing null and skipping it later adds passes.', 'Guarding child pushes.'),
    N(46, 'Queues the left child.', 'It gets its turn after the nodes already waiting.', 'push at the back of the queue.', 'A stack would give preorder, which also keeps parents first.', 'Breadth-first traversal.'),
    N(48, 'Checks for a right child in the original tree.', 'It must be inserted too.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
    N(49, 'Queues the right child.', 'Every original node is visited once.', 'push at the back of the queue.', 'The order among siblings does not change the result.', 'Breadth-first traversal.'),
    N(52, 'Returns both trees written level by level.', 'The answer is the small part first, then the big part.', 'levels turns each tree into a plain list; an empty tree gives [].', 'Returning the roots would hand back node objects.', 'Returning a pair of results.'),
  ],
  complexity: { time: 'O(n·h)', space: 'O(n)', reason: 'Each of the n values is inserted by walking down a new tree as tall as h, and n new nodes are created.' },
};

export const splitBst = problem<In, Out>({
  id: 'split-bst',
  title: 'Split BST',
  source: restCredit(658, 'Split BST', [tufPage('split-bst', 'Split BST'), doocs(776, 'Split BST'), leetcode('split-bst', 776, 'Split BST')]),
  family: 'tree',
  catalogueIds: ['t0658'],
  fields: [
    { name: 'tree', label: 'BST, level by level', hint: `Values row by row, null for a missing child: 40, 20, 70, 10, 30. A valid BST with distinct values 0 to 99, 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'target', label: 'Target', hint: 'A whole number from 0 to 1000; values up to it go to the first tree.' },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 0 to 99 forming a BST; target 0 to 1000. (The original allows up to 50 nodes with values up to 1000; nine keep every move visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const off = t.input.find((v) => v !== null && v < 0);
    if (off !== undefined && off !== null) return err('tree', `${S(off)} is below 0; every value must be 0 to 99.`);
    const { root, shape } = build(t.input);
    if (!isBst(shape)) return err('tree', 'This tree is not a binary search tree with distinct values: an inorder walk must give strictly increasing values.');
    const target = intValue(raw['target'], 'target', 0, 1000);
    if (!target.ok) return target;
    return { ok: true, input: { root, target: target.input, shape } };
  },
  oracle({ shape, target }) {
    const pre: number[] = [];
    const walk = (id: number | null): void => {
      if (id === null) return;
      const s = shape[id];
      if (s === undefined) return;
      pre.push(s.value);
      walk(s.left);
      walk(s.right);
    };
    walk(shape.length === 0 ? null : 0);
    const make = (vals: number[]): Level => {
      const kids = new Map<number, [number | null, number | null]>();
      let top: number | null = null;
      for (const v of vals) {
        kids.set(v, [null, null]);
        if (top === null) {
          top = v;
          continue;
        }
        let at: number = top;
        for (;;) {
          const pair = kids.get(at) ?? [null, null];
          const side = v < at ? 0 : 1;
          const nxt = pair[side];
          if (nxt === null) {
            pair[side] = v;
            break;
          }
          at = nxt;
        }
      }
      const out: Level = [];
      const q: Array<number | null> = [top];
      while (q.length > 0) {
        const x = q.shift() ?? null;
        out.push(x);
        if (x !== null) q.push(...(kids.get(x) ?? [null, null]));
      }
      while (out.length > 0 && out[out.length - 1] === null) out.pop();
      return out;
    };
    return [make(pre.filter((v) => v <= target)), make(pre.filter((v) => v > target))];
  },
  format: (o) => `${levelText(o[0])}, ${levelText(o[1])}`,
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Recursive split along one root-to-leaf path',
    idea: 'Look at the root. If it is at most target, the root and its whole left subtree belong to the small part; only its right subtree needs splitting, and the small piece of that becomes the root\'s new right child. Otherwise mirror it on the left. Only the nodes on one path down are touched, O(h) steps, and every other link stays as it was.',
    watch: ['node.id', 'node.val', 'low.val', 'high.val', 'small.val', 'big.val', 'cur.val', 'out'],
    say: {
      4: () => 'Reaches an empty spot: both pieces of an empty subtree are empty, so it returns [null, null].',
      9: (v: Vars) => `Node ${S(v['node.val'])} stays the top of the small piece (its right child is now the small piece found below), and the big piece from below goes up unchanged.`,
      13: (v: Vars) => `Node ${S(v['node.val'])} stays the top of the big piece (its left child is now the big piece found below), and the small piece from below goes up unchanged.`,
    },
    listing: `function solve({ root, target }) {
  function split(node) {
    if (node === null) {
      return [null, null];
    }
    if (node.val <= target) {
      const [low, high] = split(node.right);
      node.right = low;
      return [node, high];
    }
    const [low, high] = split(node.left);
    node.left = high;
    return [low, node];
  }
  function levels(top) {
    const out = [];
    const queue = [top];
    while (queue.length > 0) {
      const cur = queue.shift();
      out.push(cur === null ? null : cur.val);
      if (cur !== null) {
        queue.push(cur.left, cur.right);
      }
    }
    while (out.length > 0 && out[out.length - 1] === null) {
      out.pop();
    }
    return out;
  }
  const [small, big] = split(root);
  return [levels(small), levels(big)];
}`,
    notes: [
      header,
      N(2, 'Declares split, which cuts the subtree under node into a small and a big piece.', 'The same cut applies to every subtree, so it recurses.', 'Returns a pair: the top of the small piece, then the top of the big piece.', 'Returning one piece at a time would need two walks down.', 'Splitting a search tree at a key.'),
      N(3, 'Checks for an empty subtree.', 'An empty subtree splits into two empty pieces.', 'A strict comparison with null.', 'Checking children before each call would repeat the test.', 'The base case of a tree recursion.'),
      N(4, 'Returns two empty pieces.', 'There is nothing to place on either side.', 'A pair of nulls.', 'Returning undefined would break the destructuring above.', 'Ending a recursive split.'),
      N(6, 'Checks whether node belongs to the small part.', 'Values up to target, target included, go to the small part.', 'Compares node.val with target once.', 'Using < would send a value equal to target to the big part.', 'Choosing the side of a split.'),
      N(7, 'Splits the right subtree into low and high.', 'The left subtree is all smaller, so it already fits the small part; only the right side can be mixed.', 'Destructures the pair returned by the recursive call.', 'Splitting both sides would do needless work on the left.', 'Recursing down one path of a BST.'),
      N(8, 'Hangs the small piece of the right side under node.', 'Those values are bigger than node and at most target, so they belong to its right.', 'Overwrites node.right with low (possibly null).', 'Creating a new node would copy data the old one already holds.', 'Relinking a tree in place.'),
      N(9, 'Returns node as the small piece and high as the big piece.', 'Everything in node\'s subtree is now placed.', 'A pair, small first.', 'Returning high first would mix up the two pieces at every level.', 'Passing a split result back up.'),
      N(11, 'Splits the left subtree into low and high.', 'node is above target, so its right subtree is all big; only the left can be mixed.', 'Destructures the pair from the recursive call.', 'The mirror image of line 7.', 'Recursing down one path of a BST.'),
      N(12, 'Hangs the big piece of the left side under node.', 'Those values are above target and below node, so they belong to its left.', 'Overwrites node.left with high (possibly null).', 'Leaving the old left child would keep small values in the big piece.', 'Relinking a tree in place.'),
      N(13, 'Returns low as the small piece and node as the big piece.', 'Everything in node\'s subtree is now placed.', 'A pair, small first.', 'The order is fixed so the caller always reads small, then big.', 'Passing a split result back up.'),
      ...levelsNotes(15),
      N(30, 'Splits the whole tree, into small and big.', 'The two pieces are the answer, still as nodes.', 'One call from the root; destructuring names both tops.', 'Calling split twice would relink the tree twice.', 'Starting a recursion that returns a pair.'),
      N(31, 'Returns both pieces written level by level.', 'The answer is two value lists, small part first.', 'levels turns each piece into a list; an empty piece gives [].', 'Returning node objects would hand back linked data.', 'Returning a pair of results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The split itself visits only one root-to-leaf path, O(h) time and O(h) recursion; writing both trees out level by level visits all n nodes.' },
  },
  teaching: {
    statement: 'You are given a binary search tree with distinct values and a number target. Cut it into two BSTs: one holding every value less than or equal to target, the other holding every value greater than target. Reuse the original nodes and keep as much of the original shape as possible: whenever two nodes end up in the same tree and one was an ancestor of the other, it stays an ancestor. Return both trees, small one first.',
    inputFormat: 'tree: the BST level by level, null for a missing child, distinct values 0 to 99, at least one node. target: a whole number 0 to 1000.',
    outputFormat: 'Two level-order lists separated by a comma: the tree of values up to target, then the tree of values above it; an empty tree is [].',
    intuition: 'Compare the root with target. If the root is small, its left subtree is entirely small too, so the root keeps it. The right subtree may be mixed: split it, keep its small piece as the root\'s new right child, and pass its big piece upward. Each step settles one node and goes down one level.',
    bruteForce: 'Walk the tree in level order and insert each value into a fresh small or big BST. Parents arrive before children, so ancestry is kept: O(n·h) time and O(n) new nodes.',
    optimal: 'Recursive split: at each node keep one side whole and recurse into the other, relinking one child. O(h) for the split itself, plus O(n) to write the answer out.',
    edgeCases: [
      'target below every value → the first tree is empty: [].',
      'target at or above every value → the second tree is empty.',
      'A value equal to target goes into the first tree, including the value 0 when target is 0.',
      'A single node or a one-sided chain still splits along that one path.',
    ],
    mistakes: [
      'Sending a value equal to target to the big tree (using < instead of <=).',
      'Splitting both subtrees of every node, which works but throws away the O(h) bound.',
      'Rebuilding with sorted (inorder) inserts, which turns each part into a chain and loses the original shape.',
      'Forgetting to relink the child that changed, so small values stay attached to the big tree.',
    ],
    hints: [
      'If the root is at most target, which of its two subtrees is certainly in the small part already?',
      'After splitting that other subtree, where does each of its two pieces go?',
    ],
    interview: 'Clarify which side a value equal to target goes to and that the original structure should be kept. Present the recursive split with its pair return value, O(h) time and stack, and mention that the same split is the core operation of treaps and other split/merge trees.',
  },
  examples: [
    { name: 'Cut through the middle', raw: { tree: '50, 30, 70, 20, 40, 60, 80', target: '45' }, why: 'The path goes 50 → 30 → 40: 30 keeps 20 and 40, and 50 loses its left side: [30, 20, 40] and [50, null, 70, 60, 80].' },
    { name: 'Value 0 equals target', raw: { tree: '5, 0, 9', target: '0' }, why: 'Only 0 is at most 0, and an equal value goes to the first tree: [0] and [5, null, 9].' },
    { name: 'Single node, equal to target', raw: { tree: '7', target: '7' }, why: 'The smallest tree; 7 is at most 7, so the second tree is empty: [7] and [].' },
    { name: 'Chain, cut in the middle', raw: { tree: '10, null, 20, null, 30, null, 40', target: '25' }, why: 'A skewed tree as deep as it is long: [10, null, 20] and [30, null, 40].' },
    { name: 'Target below everything', raw: { tree: '8, 3, 12', target: '1' }, why: 'Every value is above 1, so the first tree is empty and the second is the whole tree.' },
  ],
  generate(rand) {
    const hi = rand() < 0.3 ? 12 : 99;
    const tree = randomBst(rand, 1, MAX_NODES, hi);
    const vals = tree.split(', ').filter((x) => x !== 'null').map(Number);
    const target = rand() < 0.4 ? (vals[randInt(rand, 0, vals.length - 1)] ?? 0) : randInt(rand, 0, hi + 5);
    return { tree, target: S(target) };
  },
});
