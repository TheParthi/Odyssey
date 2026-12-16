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
  const out = nums(v['out']);
  const right = nums(v['right']);
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: 0,
    current: typeof id === 'number' ? id : null,
    visited: [],
    queue: [],
    output: right.length > 0 ? [out, right] : [out],
  };
}

const header = solveNote(
  'returns the values on the outline of the tree, anticlockwise from the root',
  'root (the tree\'s top node)',
  'A plain function is enough; the tree nodes are plain objects with val, left and right.',
  'Drawing or printing the frame of a tree, and any task that splits a tree into edges and leaves.',
);

export const boundaryOfBinaryTree = problem<In, number[]>({
  id: 'boundary-of-binary-tree',
  title: 'Boundary of Binary Tree',
  source: restCredit(301, 'Boundary of Binary Tree', [
    tufPage('boundary-of-binary-tree', 'Boundary of Binary Tree'),
    doocs(545, 'Boundary of Binary Tree'),
    leetcode('boundary-of-binary-tree', 545, 'Boundary of Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0301'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 6, 2, 9, null, 4. 1 to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows up to 10⁴ nodes with values -1000 to 1000; nine keep every edge walk readable.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const { root, shape } = build(t.input);
    if (root === null) return err('tree', 'The tree needs at least one node.');
    return { ok: true, input: { root, shape } };
  },
  oracle({ shape }) {
    const at = (id: number): Shape => {
      const s = shape[id];
      if (s === undefined) throw new Error('bad id');
      return s;
    };
    const leaf = (s: Shape): boolean => s.left === null && s.right === null;
    const top = at(0);
    if (leaf(top)) return [top.value];
    const left: number[] = [];
    for (let id = top.left; id !== null; ) {
      const s = at(id);
      if (!leaf(s)) left.push(s.value);
      id = s.left ?? s.right;
    }
    const leaves: number[] = [];
    const visit = (id: number | null): void => {
      if (id === null) return;
      const s = at(id);
      if (leaf(s)) leaves.push(s.value);
      visit(s.left);
      visit(s.right);
    };
    visit(top.left);
    visit(top.right);
    const right: number[] = [];
    for (let id = top.right; id !== null; ) {
      const s = at(id);
      if (!leaf(s)) right.unshift(s.value);
      id = s.right ?? s.left;
    }
    return [top.value, ...left, ...leaves, ...right];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'List every node, then test it against both edges',
    idea: 'Visit the nodes in preorder. For each one, walk the whole left edge and the whole right edge from the root to see whether the node lies on them. Left-edge nodes and leaves go straight into the answer; right-edge nodes wait in their own list, which is reversed and added at the end. Each test can cost a full edge walk, so the work is about n × h.',
    watch: ['node.id', 'node.val', 'k', 'e.val', 'onLeft', 'onRight', 'stack.length', 'order.length', 'out', 'right'],
    listing: `function solve({ root }) {
  const out = [root.val];
  const right = [];
  const order = [];
  const stack = [root];
  let node = null;
  let e = null;
  let onLeft = false;
  let onRight = false;
  while (stack.length > 0) {
    node = stack.pop();
    order.push(node);
    if (node.right !== null) {
      stack.push(node.right);
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
  }
  for (let k = 1; k < order.length; k++) {
    node = order[k];
    onLeft = false;
    e = root.left;
    while (e !== null) {
      if (e === node) {
        onLeft = true;
      }
      e = e.left !== null ? e.left : e.right;
    }
    onRight = false;
    e = root.right;
    while (e !== null) {
      if (e === node) {
        onRight = true;
      }
      e = e.right !== null ? e.right : e.left;
    }
    if (onLeft || (node.left === null && node.right === null)) {
      out.push(node.val);
    } else if (onRight) {
      right.push(node.val);
    }
  }
  return out.concat(right.reverse());
}`,
    notes: [
      header,
      N(2, 'Starts the answer with the root value.', 'The root always opens the outline, and it must appear only once.', 'An array literal holding root.val.', 'Treating the root as part of the left edge would list it twice when it is also a leaf.', 'Seeding an answer with a part that is always there.'),
      N(3, 'Creates the waiting list for right-edge values.', 'Right-edge nodes are met top-down but must be printed bottom-up, so they wait here.', 'An empty array; it is reversed once at the very end.', 'Unshifting into the front would also work, at a higher cost per insert.', 'Collecting items that have to come out in the opposite order.'),
      N(4, 'Creates the list of all nodes in preorder.', 'Preorder meets the left edge top-down and the leaves from left to right, which is the order wanted.', 'Filled by the stack walk below.', 'A recursive preorder would give the same list with deeper calls.', 'Fixing a visiting order before classifying items.'),
      N(5, 'Puts the root on a stack for the preorder walk.', 'An explicit stack replaces recursion and keeps the walk flat.', 'The stack starts with just the root.', 'Recursion would hide the stack in the call frames.', 'Iterative depth-first walks.'),
      N(6, 'Declares node, the node being looked at.', 'Declaring it once before the loops keeps it visible in the panel at every step.', 'It starts as null and is reassigned many times.', 'A const inside each loop would be invisible between passes.', 'Loop variables that several loops share.'),
      N(7, 'Declares e, the pointer that walks an edge.', 'Each edge walk moves e from the top of an edge to its last node.', 'It starts as null and is reset before every walk.', 'A separate pointer per edge would also work, at the cost of two names.', 'A cursor that is reused for several walks.'),
      N(8, 'Declares the flag onLeft.', 'It records whether the current node was found on the left edge.', 'It starts false and is reset for every node.', 'A Set of edge nodes built once would answer faster; that is the speed-up this version skips.', 'Remembering the result of a search.'),
      N(9, 'Declares the flag onRight.', 'It records whether the current node was found on the right edge.', 'It starts false and is reset for every node.', 'Combining both flags into one label string would hide the two separate tests.', 'Remembering the result of a search.'),
      N(10, 'Keeps walking while nodes wait on the stack.', 'Every node is pushed once, so the loop runs exactly n times.', 'The stack shrinks by one and grows by the node\'s children each pass.', 'A queue here would give level order, which puts leaves in the wrong order.', 'The main loop of an iterative preorder.'),
      N(11, 'Takes the top node off the stack.', 'The most recently pushed node is the next one in preorder.', 'pop removes and returns the last element.', 'shift would take the oldest node and break preorder.', 'Iterative depth-first search.'),
      N(12, 'Appends the node to the preorder list.', 'The classification loop later reads the nodes in exactly this order.', 'push adds the node object, not a copy.', 'Storing only values would lose the identity needed to compare with edge nodes.', 'Recording a visiting order.'),
      N(13, 'Checks for a right child.', 'Missing children must not be pushed, or the walk would meet null.', 'A null test on node.right.', 'Pushing null and skipping it on pop also works, with extra passes.', 'Guarding child pushes in a tree walk.'),
      N(14, 'Pushes the right child first.', 'The stack is last-in first-out, so the right child pushed first comes out after the left one.', 'push onto the end of the array.', 'Pushing left first would give a mirrored preorder.', 'Keeping left-before-right order with a stack.'),
      N(16, 'Checks for a left child.', 'Only a real child is pushed.', 'A null test on node.left.', 'The same guard as for the right child, kept separate for clarity.', 'Guarding child pushes in a tree walk.'),
      N(17, 'Pushes the left child last so it is visited next.', 'Preorder visits the left subtree before the right one.', 'push onto the end of the array, the top of the stack.', 'Recursion would visit it next without any ordering trick.', 'Iterative preorder.'),
      N(20, 'Goes through every node after the root, in preorder.', 'The root is already in the answer, so k starts at 1.', 'k runs over the indexes of order.', 'Starting at 0 would need a special case to skip the root.', 'Classifying each item of a fixed order.'),
      N(21, 'Picks the node at position k.', 'This is the node whose role is being decided.', 'A plain index into order.', 'A for...of loop would hide the index that skips the root.', 'Reading items in order.'),
      N(22, 'Resets onLeft for this node.', 'The answer from the previous node must not leak into this one.', 'Assigns false before the search.', 'Declaring the flag inside the loop would do the same reset.', 'Resetting a search flag.'),
      N(23, 'Starts e at the top of the left edge.', 'The left edge begins at the root\'s left child, not at the root itself.', 'e becomes root.left, possibly null.', 'Starting at the root would put the root on both edges.', 'Starting a fresh edge walk.'),
      N(24, 'Walks down the left edge until it runs out.', 'The edge ends below its last node, where e becomes null.', 'Each pass moves e one level down.', 'Stopping as soon as the node is found is faster; walking on keeps the code short.', 'Following a path that is defined step by step.'),
      N(25, 'Checks whether this edge node is the current node.', 'Finding the node on the edge means it belongs to the left boundary.', 'Compares the two objects by identity, which matters when values repeat.', 'Comparing values would be wrong when two nodes share a value.', 'Searching a path for one item.'),
      N(26, 'Marks the node as being on the left edge.', 'It will be printed in the left part of the outline.', 'Sets the flag to true.', 'Breaking out of the walk here would also be correct.', 'Recording that a search succeeded.'),
      N(28, 'Steps down the left edge: left child if there is one, else right child.', 'That is the rule that defines the left edge.', 'A conditional expression picks the child.', 'Always going left would stop too early on a node that has only a right child.', 'Walking the outer edge of a tree.'),
      N(30, 'Resets onRight for this node.', 'Each node gets a fresh answer for the right edge.', 'Assigns false before the search.', 'Using one shared flag for both edges would mix the answers.', 'Resetting a search flag.'),
      N(31, 'Starts e at the top of the right edge.', 'The right edge begins at the root\'s right child.', 'e becomes root.right, possibly null.', 'Starting at the root would count the root twice.', 'Starting a fresh edge walk.'),
      N(32, 'Walks down the right edge until it runs out.', 'The walk ends below the edge\'s last node.', 'Each pass moves e one level down.', 'A depth counter could stop it early; it is not needed.', 'Following a path that is defined step by step.'),
      N(33, 'Checks whether this right-edge node is the current node.', 'A match means the node belongs to the right boundary.', 'Identity comparison of two node objects.', 'A value comparison would confuse equal values.', 'Searching a path for one item.'),
      N(34, 'Marks the node as being on the right edge.', 'It may have to wait in the right list.', 'Sets the flag to true.', 'Pushing the value right here would mix the edge test with the output rule.', 'Recording that a search succeeded.'),
      N(36, 'Steps down the right edge: right child if there is one, else left child.', 'That is the mirror of the left-edge rule.', 'A conditional expression picks the child.', 'Always going right would miss edge nodes that hang to the left.', 'Walking the outer edge of a tree.'),
      N(38, 'Checks: on the left edge, or a leaf?', 'Both go out in preorder order: left edge top-down, then leaves left to right.', 'onLeft, or both children missing.', 'Testing leaves first gives the same result; either order works.', 'Deciding which part of the outline a node belongs to.'),
      N(39, 'Adds the value to the answer now.', 'Left-edge nodes and leaves appear in the outline in exactly the preorder they were met.', 'push appends the value to the end of out.', 'Collecting leaves separately and joining later also works.', 'Emitting items that are already in the right order.'),
      N(40, 'Otherwise checks whether the node is a right-edge node (not a leaf).', 'A right-edge node that is not a leaf belongs to the last part of the outline.', 'The else-if is reached only when the first test failed.', 'A separate if would also add leaves on the right edge twice.', 'The second branch of a classification.'),
      N(41, 'Parks the value in the right list.', 'Right-edge nodes must come out bottom-up, the reverse of how they are met.', 'push onto right; the list is reversed at the end.', 'Inserting at the front each time would avoid the final reverse.', 'Collecting items for reverse output.'),
      N(44, 'Returns the outline: left part and leaves, then the right edge reversed.', 'Reversing puts the right edge in bottom-up order, finishing the anticlockwise trip.', 'reverse flips right in place; concat joins the lists.', 'A loop from the end of right would avoid changing it.', 'Combining the parts of an answer.'),
    ],
    complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each of the n nodes walks both edges, and an edge is at most h nodes long (h is the height). The preorder list and the stack hold up to n nodes.' },
  },
  optimal: {
    name: 'One preorder walk with two edge flags',
    idea: 'Walk the tree once, carrying two flags: "this node is on the left edge" and "this node is on the right edge". A left-edge node or a leaf is written before its children (top-down, left to right); a right-edge node that is not a leaf is written after its children, which puts the right edge bottom-up. A child inherits an edge flag only if it is the outer child, or the only child.',
    watch: ['node.id', 'node.val', 'onLeft', 'onRight', 'leaf', 'out'],
    listing: `function solve({ root }) {
  const out = [root.val];
  function walk(node, onLeft, onRight) {
    if (node === null) {
      return;
    }
    const leaf = node.left === null && node.right === null;
    if (onLeft || leaf) {
      out.push(node.val);
    }
    walk(node.left, onLeft, onRight && node.right === null);
    walk(node.right, onLeft && node.left === null, onRight);
    if (onRight && !leaf) {
      out.push(node.val);
    }
  }
  walk(root.left, true, false);
  walk(root.right, false, true);
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer with the root value.', 'The root opens the outline and is handled apart, so it is never written twice.', 'An array literal holding root.val.', 'Calling walk on the root with both flags set would need extra rules for the root.', 'Seeding an answer with the part that is always present.'),
      N(3, 'Declares walk, which visits one subtree with its two edge flags.', 'The flags say whether this node lies on the left edge or the right edge of the whole tree.', 'It is called on a child together with the flags that child inherits.', 'Three separate walks (left edge, leaves, right edge) are the other common way.', 'Depth-first walks that carry facts down from the parent.'),
      N(4, 'Checks for a missing child.', 'A call on null has nothing to visit.', 'A strict comparison with null.', 'Testing the children before each call would avoid these calls but add two tests.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty subtree.', 'Nothing below a missing child can be on the outline.', 'A bare return ends this call.', 'Returning a value is not needed: walk only adds to out.', 'Base case of a recursive walk.'),
      N(7, 'Works out whether this node is a leaf.', 'Leaves belong to the bottom of the outline, and a leaf on an edge must not be written twice.', 'Both children missing means leaf.', 'Recomputing it in both tests below would repeat the same check.', 'Naming a fact that two later tests use.'),
      N(8, 'Checks: left-edge node or leaf?', 'Both are written on the way down, so they come out top-down and left to right.', 'An or of the two facts; either one is enough.', 'Writing leaves in a second pass would need another walk.', 'Preorder output of selected nodes.'),
      N(9, 'Writes the value before visiting the children.', 'Preorder position gives the left edge top-down and the leaves from left to right.', 'push appends the value to the end of out.', 'Writing after the children would reverse the left edge.', 'Emitting in preorder.'),
      N(11, 'Visits the left child with the flags it inherits.', 'A left child stays on the left edge; it is on the right edge only if it is the only child.', 'onLeft passes as it is; onRight survives only when node.right is null.', 'Passing onRight unchanged would put inner nodes on the right edge.', 'Passing context down a recursion.'),
      N(12, 'Visits the right child with the flags it inherits.', 'A right child stays on the right edge; it is on the left edge only if it is the only child.', 'onRight passes as it is; onLeft survives only when node.left is null.', 'Passing onLeft unchanged would put inner nodes on the left edge.', 'Passing context down a recursion.'),
      N(13, 'Checks: right-edge node that is not a leaf?', 'Such nodes are written after their subtree, so the right edge comes out bottom-up.', 'onRight && !leaf; leaves were already written on the way down.', 'Collecting them in a list and reversing it later is the alternative.', 'Postorder output of selected nodes.'),
      N(14, 'Writes the right-edge value after the children.', 'By now every deeper node, including the leaves below, is already written.', 'push appends the value to the end of out.', 'Writing it before the children would list the right edge top-down, the wrong way round.', 'Emitting in postorder.'),
      N(17, 'Walks the left subtree, starting on the left edge.', 'The root\'s left child is the top of the left edge (when it exists).', 'onLeft true, onRight false.', 'If the root has no left child, the call returns at once and the left edge is empty.', 'Starting a recursion with initial flags.'),
      N(18, 'Walks the right subtree, starting on the right edge.', 'The root\'s right child is the top of the right edge (when it exists).', 'onLeft false, onRight true.', 'Mixing both subtrees into one call would need the root to be special inside walk.', 'Starting a recursion with initial flags.'),
      N(19, 'Returns the outline.', 'Both subtrees have been walked, so every boundary value has been written once.', 'out is returned as it is.', 'No sorting or joining is needed: the visit order is the answer order.', 'Returning an accumulated list.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once with constant work. The recursion is as deep as the tree (up to n for a chain) and the answer holds up to n values.' },
  },
  teaching: {
    statement: 'Walk around the outside of a binary tree anticlockwise, starting at the root, and list the values you pass. First the root. Then the left edge going down: start at the root\'s left child and keep moving to the left child, or to the right child when there is no left one, stopping before a leaf. Then every leaf from left to right. Then the right edge going up, which is the mirror of the left edge (start at the root\'s right child, prefer right children), listed from the bottom up, again without leaves. If the root has no left child the left edge is empty, and the same for the right. No node is listed twice.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 6, 2, 9, null, 4. At least one node. Each node also carries its position number (id) for the picture.',
    outputFormat: 'A list of values: root, left edge (top-down), leaves (left to right), right edge (bottom-up).',
    intuition: 'Preorder meets the left edge from the top and the leaves from left to right — exactly the order wanted for the first parts. The right edge is wanted bottom-up, which is what postorder gives. So one walk, writing left-edge nodes and leaves before the children and right-edge nodes after them, produces the whole outline.',
    bruteForce: 'List the nodes in preorder and, for each, walk both edges from the root to see whether it lies on one. About n × h work, where h is the height.',
    optimal: 'One recursive preorder walk carrying two flags (on the left edge, on the right edge), writing left-edge nodes and leaves on the way down and right-edge nodes on the way up: O(n) time.',
    edgeCases: [
      'A single node → just the root; it is not a leaf of the outline a second time.',
      'Root with no left child → the left edge is empty and the outline goes from the root straight to the leaves.',
      'A chain that only goes left → root, the chain, and the last node as the only leaf; the right edge is empty.',
      'Values may be negative or repeated; nodes are compared as objects, never by value.',
    ],
    mistakes: [
      'Writing the root again as a leaf or as part of an edge when the tree has one node.',
      'Starting the left edge at the root itself, which lists the root twice.',
      'Always stepping left on the left edge, which misses edge nodes that only have a right child.',
      'Listing the right edge top-down instead of bottom-up.',
      'Listing the leaf at the end of an edge twice (once as edge, once as leaf).',
    ],
    hints: [
      'Split the outline into three parts: left edge, leaves, right edge. Which visit order gives each part in the order you need?',
      'A child of a left-edge node is on the left edge if it is the left child — or the only child.',
      'Writing a node after its children reverses the order of a top-down path.',
    ],
    interview: 'Pin down the definition first: is the root\'s missing left subtree an empty left edge, and are leaves excluded from the edges? Then present three walks (edges and leaves) or the single flagged preorder. Mention that duplicates are avoided by excluding leaves from the edges, not by a seen set.',
  },
  examples: [
    { name: 'Left edge that turns right', raw: { tree: '6, 2, 9, null, 4, 7, 1, 3, 5, null, 8' }, why: 'Node 2 has only a right child, so the left edge continues through 4; node 9 is a right-edge node written after the leaves: 6, 2, 4, 3, 5, 8, 1, 9.' },
    { name: 'Single node', raw: { tree: '-7' }, why: 'The smallest tree: the root alone, written once, with a negative value.' },
    { name: 'No left subtree', raw: { tree: '5, null, 8, 3, null, -2, 4' }, why: 'The left edge is empty; the right edge bends left through 3 because 8 has no right child: 5, -2, 4, 3, 8.' },
    { name: 'Left-leaning chain', raw: { tree: '4, 3, null, 2, null, 1' }, why: 'A skewed tree as deep as it is long: the chain is the left edge and its last node is the only leaf.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, 1, MAX_NODES) };
  },
});
