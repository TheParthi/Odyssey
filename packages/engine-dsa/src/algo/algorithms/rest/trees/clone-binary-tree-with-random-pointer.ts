import type { LineNote, Parsed, Viz } from '../../../types.js';
import { err, writeLevelTree, type TreeNode } from '../../../inputs.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it: value, children and one extra pointer to any node (or null). */
interface RNode {
  val: number;
  left: RNode | null;
  right: RNode | null;
  random: RNode | null;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: RNode | null;
  readonly shape: ReadonlyArray<Shape>;
  readonly randoms: ReadonlyArray<number | null>;
}

/** One copied node: value, then the positions of its left child, right child and random target (-1 for none). */
type Out = number[][];

const MAX_NODES = 8;

/** Nodes in level order (their position is their number) and the tree's shape. */
function build(level: Level): { nodes: RNode[]; shape: Shape[] } {
  const slots = level.map((v): RNode | null => (v === null ? null : { val: v, left: null, right: null, random: null }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is RNode => n !== null);
  const index = new Map(nodes.map((n, i) => [n, i] as const));
  const at = (n: RNode | null): number | null => (n === null ? null : (index.get(n) ?? null));
  const shape = nodes.map((n, i) => ({ id: i, value: n.val, left: at(n.left), right: at(n.right) }));
  return { nodes, shape };
}

function picture(v: Vars, input: In): Viz {
  const x = v['node.val'];
  const id = typeof x === 'number' ? (input.shape.find((s) => s.value === x)?.id ?? null) : null;
  const target = id === null ? null : (input.randoms[id] ?? null);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length > 0 ? 0 : null,
    current: id,
    visited: [],
    queue: target === null ? [] : [target],
    output: [],
  };
}

/** The writer both listings end with: number the copy's nodes in level order and describe each one. */
const tail = `  if (copy !== null) {
    order.push(copy);
  }
  while (k < order.length) {
    node = order[k];
    if (node.left !== null) {
      order.push(node.left);
    }
    if (node.right !== null) {
      order.push(node.right);
    }
    k += 1;
  }
  return order.map((n) => [n.val, order.indexOf(n.left), order.indexOf(n.right), order.indexOf(n.random)]);
}`;

function tailNotes(at: number): LineNote[] {
  return [
    N(at, 'Checks whether the copy has a root at all.', 'An empty tree has nothing to number, and order must hold only real nodes.', 'Compares copy with null.', 'Putting null in order would make the walk below read null.left.', 'Guarding a walk against an empty structure.'),
    N(at + 1, 'Puts the copy\'s root first in the numbering.', 'Level order starts at the root, which gets number 0.', 'push adds the root of the copy to order.', 'Starting from the original root would describe the input instead of the copy.', 'Seeding a breadth-first walk.'),
    N(at + 3, 'Walks while some numbered node has not been expanded yet.', 'order doubles as the queue: nodes are added at the end and read at position k.', 'Stops when k catches up with the length of order.', 'A separate queue would work; reusing order keeps the numbering for free.', 'Breadth-first walks that also record the visiting order.'),
    N(at + 4, 'Takes the k-th copied node.', 'Its children get the next free numbers.', 'node becomes order[k], a node of the copy.', 'Shifting from the front would lose the numbering kept in order.', 'Reading the next node of a level-order walk.'),
    N(at + 5, 'Checks for a left child in the copy.', 'Only real children get a number.', 'Compares node.left with null.', 'Pushing nulls would give missing children numbers too.', 'Skipping gaps in a breadth-first walk.'),
    N(at + 6, 'Numbers the left child next.', 'Left comes before right within a level.', 'push adds node.left at the end of order.', 'Pushing right first would mirror the numbering.', 'Expanding a node in a breadth-first walk.'),
    N(at + 8, 'Checks for a right child in the copy.', 'Only real children get a number.', 'Compares node.right with null.', 'Pushing nulls would give missing children numbers too.', 'Skipping gaps in a breadth-first walk.'),
    N(at + 9, 'Numbers the right child next.', 'It follows its left sibling in level order.', 'push adds node.right at the end of order.', 'Recursion would number depth first, which is a different order from the input.', 'Expanding a node in a breadth-first walk.'),
    N(at + 11, 'Moves on to the next numbered node.', 'Every node in order must be expanded once.', 'Adds 1 to k, the read position.', 'A for loop over order works the same, since order only grows at the end.', 'Advancing a read pointer through a growing list.'),
    N(at + 13, 'Describes every copied node by its value and the numbers of its left, right and random targets.', 'indexOf finds a pointer\'s target inside the copy; a target outside the copy would show up as -1 against an expected number.', 'map builds one small list per node; -1 means "no node" for each pointer.', 'Returning the copy\'s root is what the original asks; numbers make the deep copy checkable.', 'Turning a pointer structure into plain values that can be compared.'),
  ];
}

const header = solveNote(
  'builds a deep copy of the tree, random pointers included, and describes the copy node by node',
  'root (the original tree\'s top node, or null)',
  'A plain function; each copied node is a plain object { val, left, right, random } made on one line.',
  'Copying any linked structure with extra cross links: object graphs, undo snapshots, saved game states.',
);

export const cloneBinaryTreeWithRandomPointer = problem<In, Out>({
  id: 'clone-binary-tree-with-random-pointer',
  title: 'Clone Binary Tree with Random Pointer',
  source: restCredit(492, 'Clone Binary Tree with Random Pointer', [
    tufPage('clone-binary-tree-with-random-pointer', 'Clone Binary Tree with Random Pointer'),
    doocs(1485, 'Clone Binary Tree With Random Pointer'),
    leetcode('clone-binary-tree-with-random-pointer', 1485, 'Clone Binary Tree With Random Pointer'),
  ]),
  family: 'tree',
  catalogueIds: ['t0492'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null for a missing child: 5, 8, 3, null, 6. Up to ${S(MAX_NODES)} nodes with different values from 1 to 99. Write null for an empty tree.`,
    },
    {
      name: 'random',
      label: 'Random pointer of each node',
      hint: 'One entry per node, in level order: the number of the node it points to (0 = the root, counting real nodes row by row), or null. Leave empty for an empty tree.',
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes with different values from 1 to 99; one random entry per node. (The original allows up to 1000 nodes with values up to 10⁶, repeats allowed; distinct values let the picture name each node.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    const { nodes, shape } = build(t.input);
    const seen = new Set<number>();
    for (const n of nodes) {
      if (n.val < 1) return err('tree', `${S(n.val)} is below 1; values run from 1 to 99.`);
      if (seen.has(n.val)) return err('tree', `${S(n.val)} appears twice; every node needs its own value.`);
      seen.add(n.val);
    }
    const parts = (raw['random'] ?? '').replace(/[[\]]/g, ' ').split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== nodes.length) return err('random', `Give exactly one entry per node: the tree has ${S(nodes.length)} node(s) but ${S(parts.length)} entr${parts.length === 1 ? 'y was' : 'ies were'} given.`);
    const randoms: Array<number | null> = [];
    for (const p of parts) {
      if (/^(null|none|#)$/i.test(p)) {
        randoms.push(null);
        continue;
      }
      if (!/^\d+$/.test(p) || Number(p) >= nodes.length) return err('random', `"${p}" is not null or a node number from 0 to ${S(nodes.length - 1)}.`);
      randoms.push(Number(p));
    }
    nodes.forEach((n, i) => {
      const r = randoms[i];
      n.random = r === null || r === undefined ? null : (nodes[r] ?? null);
    });
    return { ok: true, input: { root: nodes[0] ?? null, shape, randoms } };
  },
  oracle({ shape, randoms }) {
    return shape.map((s) => [s.value, s.left ?? -1, s.right ?? -1, randoms[s.id] ?? -1]);
  },
  format: (o) => `[${o.map((e) => `[${e.join(', ')}]`).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Copy the shape, then find each random target by walking both trees',
    idea: 'First copy the tree\'s shape recursively, leaving every random pointer empty. Then, for each original node with a random pointer, walk the original and the copy side by side from their roots until the walk reaches the target; the copy node reached at that moment is the target\'s twin. No lookup table is used, but each search can visit the whole tree.',
    watch: ['node.val', 'order.length', 'k'],
    say: {
      29: (v) => `${S(v['node.val'])} has a random pointer, so its twin's random pointer is found by a side-by-side search from the roots.`,
    },
    listing: `function solve({ root }) {
  const order = [];
  let node = null;
  let k = 0;
  function copyShape(node) {
    if (node === null) {
      return null;
    }
    return { val: node.val, left: copyShape(node.left), right: copyShape(node.right), random: null };
  }
  function find(node, twin, target) {
    if (node === null) {
      return null;
    }
    if (node === target) {
      return twin;
    }
    const hit = find(node.left, twin.left, target);
    if (hit !== null) {
      return hit;
    }
    return find(node.right, twin.right, target);
  }
  function link(node, twin) {
    if (node === null) {
      return;
    }
    if (node.random !== null) {
      twin.random = find(root, copy, node.random);
    }
    link(node.left, twin.left);
    link(node.right, twin.right);
  }
  const copy = copyShape(root);
  link(root, copy);
${tail}`,
    notes: [
      header,
      N(2, 'Creates order, the copy\'s nodes in level order.', 'The answer describes the copy node by node, numbered row by row.', 'An empty array, filled after the copy is finished.', 'Declaring it later would leave it uninitialised while the copy is built.', 'Preparing the output list up front.'),
      N(3, 'Declares node, the cursor of the final numbering walk.', 'The helper functions take their own node parameter; this one is used at the end.', 'Starts as null until the walk sets it.', 'Using a different name for the cursor works just as well.', 'Preparing a cursor before a loop.'),
      N(4, 'Declares k, the read position in order.', 'order is used as a queue that is never shrunk, so a read pointer is needed.', 'Starts at 0, the root\'s number.', 'shift on a second queue is the other common choice.', 'A read pointer for a list used as a queue.'),
      N(5, 'Defines copyShape, which copies values and child links only.', 'Random targets may lie anywhere, so they are filled in after the whole shape exists.', 'Called with an original node, returns its fresh copy.', 'Copying random at once would need the target\'s copy, which may not exist yet.', 'Splitting a copy into an easy pass and a hard pass.'),
      N(6, 'Checks for a missing node.', 'A missing child is copied as a missing child.', 'Compares node with null.', 'Checking children before each call also works but repeats the test twice.', 'The base case of a recursive tree walk.'),
      N(7, 'Returns null for the missing node.', 'The copy must have the same gaps as the original.', 'Returns null to the caller.', 'Returning an empty object would invent a node.', 'Ending a branch of the recursion.'),
      N(9, 'Builds the twin with copied children and an empty random pointer.', 'Children are copied by the recursive calls; random waits for the second pass.', 'An object literal whose left and right are the copies of the original children.', 'A class with a constructor is the original\'s style; a one-line object is the same shape.', 'Recursive deep copy of a tree.'),
      N(11, 'Defines find, which walks the original and the copy together.', 'The twin of a target sits at the same position in the copy as the target in the original.', 'node and twin move in step; target is the original node being looked for.', 'A map from original to copy would answer in O(1); this approach avoids one on purpose.', 'Locating a matching position in two identical structures.'),
      N(12, 'Checks whether this branch has run out.', 'An empty branch cannot contain the target.', 'Compares node with null.', 'twin is null at the same moment, because the shapes match.', 'The base case of a search.'),
      N(13, 'Reports "not here".', 'The caller then tries the other branch.', 'Returns null to the caller.', 'Throwing an exception would be clumsy for an expected miss.', 'Signalling a failed search.'),
      N(15, 'Checks whether this original node is the target.', 'The target is identified by identity, not value.', 'Compares the node objects with ===.', 'Comparing values also works here only because values are distinct.', 'Recognising the goal of a search.'),
      N(16, 'Returns the twin at the same position.', 'That twin is the copy of the target, which the random pointer must reach.', 'Returns twin, the copy at this spot.', 'Returning node would point the copy back into the original tree.', 'Ending a search with its result.'),
      N(18, 'Searches the left branches of both trees.', 'The target may be anywhere; the left side is tried first.', 'hit holds the twin found there, or null.', 'Searching right first would find the same node, in a different number of steps.', 'Depth-first search of a tree.'),
      N(19, 'Checks whether the left search found the target.', 'If it did, the right side need not be searched.', 'Compares hit with null.', 'Searching both sides every time would waste steps.', 'Stopping a search early.'),
      N(20, 'Passes the found twin up.', 'Every caller on the way up returns the same twin.', 'Returns hit unchanged to the caller.', 'Storing it in an outer variable would also work.', 'Returning a result through recursion.'),
      N(22, 'Searches the right branches of both trees.', 'The target was not on the left, so it must be on the right or absent.', 'The result of the right search is returned as it is.', 'A loop with an explicit stack does the same search.', 'The last branch of a depth-first search.'),
      N(24, 'Defines link, the second pass that fills random pointers.', 'Now every twin exists, so each random target has a copy to point at.', 'Walks the original and the copy together.', 'Doing it in copyShape would find missing twins.', 'A second pass over a finished structure.'),
      N(25, 'Checks for a missing node.', 'There is nothing to link below a gap.', 'Compares node with null.', 'twin is null at the same time, as the shapes match.', 'The base case of a recursive walk.'),
      N(26, 'Returns from an empty branch.', 'Nothing to fill in here.', 'A bare return with no value.', 'Checking children before each call would avoid these calls.', 'Ending a branch of the recursion.'),
      N(28, 'Checks whether this original node has a random pointer.', 'Only those nodes need a search.', 'Compares node.random with null.', 'Calling find with a null target would walk the whole tree for nothing.', 'Skipping work that is not needed.'),
      N(29, 'Points the twin\'s random pointer at the copy of the target.', 'The copy must not point back into the original tree.', 'find walks both trees from their roots to the target.', 'Assigning node.random directly would be a shallow copy, the classic mistake.', 'Fixing cross links after a deep copy.'),
      N(31, 'Links the left subtree.', 'Every node must be visited once.', 'Recurses with the left children of both trees.', 'Any traversal order works for this pass.', 'Walking two trees in step.'),
      N(32, 'Links the right subtree.', 'The right side needs its random pointers too.', 'Recurses with the right children of both trees.', 'Any traversal order works for this pass.', 'Walking two trees in step.'),
      N(34, 'Copies the shape of the whole tree.', 'The first pass gives every original node a twin.', 'copy is the new root, or null for an empty tree.', 'One pass with a map is the optimal approach.', 'Starting the first pass.'),
      N(35, 'Fills in the random pointers.', 'The second pass runs now that every twin exists.', 'Starts link at both roots.', 'Skipping it would leave every random pointer null.', 'Starting the second pass.'),
      ...tailNotes(36),
    ],
    complexity: { time: 'O(n²)', space: 'O(h)', reason: 'Each of up to n random pointers starts a search that may visit all n nodes. Apart from the copy itself and the answer, only the recursion stack of height h is used.' },
  },
  optimal: {
    name: 'One recursive pass with a map from each node to its twin',
    idea: 'Keep a map from every original node to its copy. To clone a node, return its copy at once if the map already has one; otherwise make the copy, record it in the map before anything else, and clone the left child, the right child and the random target the same way. A random target that has not been reached yet is simply cloned early, and found in the map when the walk reaches it later.',
    watch: ['node.val', 'twins.size', 'order.length', 'k'],
    say: {
      13: (v) => `A fresh twin is made for ${S(v['node.val'])}, with all three pointers empty for now.`,
      15: (v) => `The twin of ${S(v['node.val'])} gets the copy of its left child.`,
      16: (v) => `The twin of ${S(v['node.val'])} gets the copy of its right child.`,
      17: (v) => `The twin of ${S(v['node.val'])} gets the copy of its random target (found in the map, or cloned now).`,
    },
    listing: `function solve({ root }) {
  const twins = new Map();
  const order = [];
  let node = null;
  let k = 0;
  function clone(node) {
    if (node === null) {
      return null;
    }
    if (twins.has(node)) {
      return twins.get(node);
    }
    const twin = { val: node.val, left: null, right: null, random: null };
    twins.set(node, twin);
    twin.left = clone(node.left);
    twin.right = clone(node.right);
    twin.random = clone(node.random);
    return twin;
  }
  const copy = clone(root);
${tail}`,
    notes: [
      header,
      N(2, 'Creates twins, the map from each original node to its copy.', 'Random pointers can reach nodes in any order, so a node may be needed before or after the walk reaches it.', 'A Map keyed by the node objects themselves.', 'Keying by value would break as soon as two nodes share a value.', 'Deep copies of graphs with shared or cyclic links.'),
      N(3, 'Creates order, the copy\'s nodes in level order.', 'The answer describes the copy node by node, numbered row by row.', 'An empty array, filled after the copy is finished.', 'Declaring it later would leave it uninitialised while the copy is built.', 'Preparing the output list up front.'),
      N(4, 'Declares node, the cursor of the final numbering walk.', 'clone has its own node parameter; this one is used at the end.', 'Starts as null and is set from order later.', 'A different name for the cursor works just as well.', 'Preparing a cursor before a loop.'),
      N(5, 'Declares k, the read position in order.', 'order is used as a queue that is never shrunk, so a read pointer is needed.', 'Starts at 0, the root\'s number.', 'shift on a second queue is the other common choice.', 'A read pointer for a list used as a queue.'),
      N(6, 'Defines clone, which returns the one copy of a node.', 'Whoever asks first (parent or random pointer) triggers the copy; later askers reuse it.', 'Takes an original node or null, returns its twin or null.', 'Two passes (shape, then random) also work with the same map.', 'Memoised recursion over a linked structure.'),
      N(7, 'Checks for a missing node.', 'Missing children and missing random targets copy to null.', 'Compares node with null.', 'Checking before each call would repeat the test three times.', 'The base case of a recursive copy.'),
      N(8, 'Returns null for a missing node.', 'The copy must have the same gaps as the original.', 'Returns null to the caller.', 'Returning an empty object would invent a node.', 'Ending a branch of the recursion.'),
      N(10, 'Checks whether this node already has a twin.', 'A node reached a second time, by a random pointer or after being cloned early, must not be copied twice.', 'Map.has looks the node object up.', 'A visited flag on the original would change the input, which the copy should not do.', 'Memoisation: answering a repeated question from a table.'),
      N(11, 'Returns the existing twin.', 'Every pointer to this node in the copy must reach the same twin.', 'Map.get returns the stored copy.', 'Making a new copy here would split one node into two.', 'Reusing a stored answer.'),
      N(13, 'Makes the twin with all pointers empty for now.', 'The pointers are filled in by the next lines, once their targets are cloned.', 'A plain object with the same value and null links.', 'A NodeCopy class is the original\'s style; the one-line object is the same shape.', 'Allocating the copy of one node.'),
      N(14, 'Records the twin in the map before recursing.', 'A random pointer below may lead back to this node; it must find the twin instead of starting again forever.', 'Map.set stores original → copy.', 'Recording after the recursive calls could loop without end on a pointer back up.', 'Registering a node before exploring from it, as in graph cloning.'),
      N(15, 'Copies the left child and attaches it.', 'The copy keeps the original\'s shape.', 'Calls clone on node.left and stores the result.', 'Order of the three calls does not change the result, only the order of copying.', 'Recursive deep copy.'),
      N(16, 'Copies the right child and attaches it.', 'The copy keeps the original\'s shape.', 'Calls clone on node.right and stores the result.', 'An explicit stack would avoid recursion for very deep trees.', 'Recursive deep copy.'),
      N(17, 'Copies the random target and attaches it.', 'The twin\'s random pointer must lead to a node of the copy, never of the original.', 'Calls clone on node.random; the map returns an existing twin or a new one.', 'Assigning node.random directly would leave the copy pointing into the original.', 'Fixing cross links during a deep copy.'),
      N(18, 'Returns the finished twin.', 'The caller attaches it as a child or a random target.', 'Returns twin with all three links set.', 'Returning only the value would lose the structure.', 'Returning a built object from recursion.'),
      N(20, 'Clones the whole tree from the root.', 'The root\'s clone triggers every other clone.', 'copy is the new root, or null for an empty tree.', 'Cloning nodes in level order with a queue is the other common way.', 'Starting a recursive copy.'),
      ...tailNotes(21),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is copied once; every later request for it is a single map lookup. The map holds n entries and the recursion stack is at most the height of the tree.' },
  },
  teaching: {
    statement: 'Each node of a binary tree has a value, a left child, a right child and a random pointer that may point to any node of the same tree or be null. Build a deep copy: new nodes with the same values, the same shape, and random pointers that lead to the matching new nodes. No pointer of the copy may lead back into the original tree.',
    inputFormat: 'tree: values row by row, null for a missing child, up to 8 nodes with different values from 1 to 99. random: one entry per node in level order, the number of the node it points to (counting real nodes row by row from 0) or null.',
    outputFormat: 'One entry per copied node in level order: [value, left, right, random], where each pointer is the number of its target in the copy, or -1 when there is none.',
    intuition: 'The children are easy to copy recursively; the random pointers are the problem, because their target may not have been copied yet. A map from each original node to its copy settles it: whoever needs a node first creates its copy, and everyone after that looks it up.',
    bruteForce: 'Copy the shape first, then for each random pointer walk the original and the copy side by side from the roots until the target is reached: O(n²) time, no map.',
    optimal: 'One recursive pass with a map from original to copy; each node is copied exactly once and every pointer is resolved through the map: O(n) time and O(n) memory.',
    edgeCases: [
      'Empty tree → the copy is empty and the answer is [].',
      'A random pointer to the node itself → the twin points at itself, found in the map at once.',
      'A random pointer to a node not reached yet → that node is cloned early and reused when the walk arrives.',
      'A skewed chain → recursion as deep as the number of nodes.',
    ],
    mistakes: [
      'Copying random as node.random, so the copy points into the original tree (a shallow copy).',
      'Recording the twin in the map after the recursive calls, so a random pointer back up starts an endless loop.',
      'Making a new copy every time a node is reached, so one original node becomes several copies.',
      'Keying the map by value, which breaks as soon as two nodes share a value.',
    ],
    hints: [
      'When you copy a node whose random target has not been copied yet, what could you do instead of waiting?',
      'How can you make sure the second request for the same original node returns the copy made by the first request?',
    ],
    interview: 'Relate it to Copy List with Random Pointer and Clone Graph: the same map from original to copy works for all three. Mention the map must be filled before recursing, and that an interleaving trick (as for lists) is possible but messy for trees.',
  },
  examples: [
    { name: 'Pointers up, down and across', raw: { tree: '5, 8, 3, null, 6', random: 'null, 0, 3, 1' }, why: '8 points up to the root, 3 points across to 6, and 6 points back up to 8, which is already in the map.' },
    { name: 'Points to itself', raw: { tree: '7', random: '0' }, why: 'A single node whose random pointer is itself: the twin must point at the twin.' },
    { name: 'Empty tree', raw: { tree: 'null', random: '' }, why: 'No nodes: nothing is copied and the description is [].' },
    { name: 'Target copied early', raw: { tree: '2, 4, 9', random: 'null, 2, 1' }, why: '4 points at 9 before the walk reaches 9, so 9 is cloned early and reused as 2\'s right child.' },
    { name: 'Skewed chain', raw: { tree: '1, 2, null, 3', random: '2, 2, 0' }, why: 'A left chain three deep: the root 1 and the middle node 2 both point at the bottom node 3, and 3 points back up to the root.' },
  ],
  generate(rand) {
    const n = rand() < 0.06 ? 0 : randInt(rand, 1, MAX_NODES);
    if (n === 0) return { tree: 'null', random: '' };
    const pool: number[] = [];
    for (let x = 1; x <= 99; x++) pool.push(x);
    const take = (): number => pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 1;
    const root: TreeNode = { val: take(), left: null, right: null };
    const all: TreeNode[] = [root];
    const chain = rand() < 0.2;
    for (let k = 1; k < n; k++) {
      const node: TreeNode = { val: take(), left: null, right: null };
      const open = chain ? [all[all.length - 1] ?? root] : all.filter((t) => t.left === null || t.right === null);
      const parent = open[randInt(rand, 0, open.length - 1)] ?? root;
      if (parent.left === null && (parent.right !== null || rand() < 0.5)) parent.left = node;
      else parent.right = node;
      all.push(node);
    }
    const random: string[] = [];
    for (let k = 0; k < n; k++) random.push(rand() < 0.3 ? 'null' : S(randInt(rand, 0, n - 1)));
    return { tree: writeLevelTree(root), random: random.join(', ') };
  },
});
