import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import {
  BUILD,
  BUILD_BRACE,
  N,
  TREE_HINT,
  type TreeIn,
  type TreeNode,
  type TreeWorld,
  buildNotes,
  credit,
  fmtList,
  fnNote,
  parseTree,
  randomTree,
  rootOf,
  solveFn,
  traceBuild,
} from './kit.js';

/**
 * The Odyssey Sheet's first binary-tree traversals (positions 312–317): inorder, preorder,
 * postorder, all three in one pass, and maximum depth. (Level order, position 315, is the legacy
 * problem in ../level-order.ts.) Every listing builds its tree with the kit's BUILD lines 2–9.
 */

const S = String;
type Out = number[];

const treeInput = {
  fields: [{ name: 'tree', label: 'Tree, level by level', hint: TREE_HINT }],
  limits: '0–15 nodes, each from -99 to 99. (The original allows up to 100 nodes and guarantees at least one; an empty tree is accepted here too.)',
  parse(raw: Readonly<Record<string, string>>) {
    const tree = parseTree(raw);
    return tree.ok ? { ok: true as const, input: { tree: tree.input } } : tree;
  },
  generate: (rand: () => number) => ({ tree: randomTree(rand, 0, 15) }),
};

/** Examples shared by the three single-order traversals. Odyssey's own trees. */
const orderExamples = [
  { name: 'Full tree', raw: { tree: '4, 7, -2, 10, 5, 3, 8' }, why: 'Every node of the top two levels has two children, so the three orders differ clearly.' },
  { name: 'Gaps and a zigzag', raw: { tree: '6, null, 9, 1, null, null, 2' }, why: 'A null slot is skipped while building, and the path bends right, left, right.' },
  { name: 'Single node', raw: { tree: '-5' }, why: 'The smallest real tree: one value, a negative one.' },
  { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes at all: the answer is an empty list.' },
  { name: 'Leaning left', raw: { tree: '3, 3, null, 1' }, why: 'A one-sided chain with a repeated value; the depth equals the node count.' },
];

/** The answer list as the picture's output row. */
const row = (out: ReadonlyArray<number>) => [[...out]];

// ───────────────────────────── recursive traversal (brute of 312–314) ─────────────────────────────

type Order = 'pre' | 'in' | 'post';
const ORDER_NAME: Record<Order, string> = { pre: 'preorder', in: 'inorder', post: 'postorder' };
const ORDER_RULE: Record<Order, string> = { pre: 'node, then left subtree, then right subtree', in: 'left subtree, then node, then right subtree', post: 'left subtree, then right subtree, then node' };

/** The three body lines of visit, in the order this traversal runs them. */
function visitBody(order: Order): string[] {
  const left = '    visit(node.left);';
  const right = '    visit(node.right);';
  const push = '    out.push(node.val);';
  return order === 'pre' ? [push, left, right] : order === 'in' ? [left, push, right] : [left, right, push];
}

function recursiveApproach(order: Order): Approach<TreeIn, Out> {
  const body = visitBody(order);
  const lineOf = { push: 13 + body.indexOf('    out.push(node.val);'), left: 13 + body.indexOf('    visit(node.left);'), right: 13 + body.indexOf('    visit(node.right);') };
  const name = ORDER_NAME[order];
  const listing = solveFn('tree', BUILD, '  const out = [];', '  function visit(node) {', '    if (node === null) return;', ...body, '  }', '  visit(root);', '  return out;');
  const notes: LineNote[] = [
    fnNote(`lists the tree's values in ${name} (${ORDER_RULE[order]})`),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', `Values are appended in exactly the order ${name} visits them.`, 'One shared array that every call of visit appends to.', 'Returning and joining lists from each call also works but copies values again and again.', 'Collecting the output of any recursive walk.'),
    N(11, 'Defines visit, which handles one subtree.', `A tree is a node plus two smaller trees, so ${name} of the whole tree is built from ${name} of each part.`, 'visit sees the enclosing out, so it can append without passing it around.', 'A recursive helper is the shortest correct form; the stack version only makes the call stack visible.', 'Any problem that splits a tree into its root and two subtrees.'),
    N(12, 'Stops at an empty subtree.', 'A null child has nothing to list; this is the base case that ends the recursion.', 'Returning at once makes every leaf call visit twice more, once per null child.', 'Checking children before calling saves those calls but repeats the test in two places.', 'The base case of every recursive tree function.'),
    N(lineOf.left, 'Lists the whole left subtree.', `In ${name} the left subtree comes ${order === 'pre' ? 'after the node and before the right subtree' : 'before both the node and the right subtree'}.`, 'The call returns only once every node under node.left has been handled.', 'Recursion keeps the way back up for free on the call stack.', 'Walking into a child subtree.'),
    N(lineOf.push, 'Records this node’s value.', `This is the point where ${name} says the node belongs: ${ORDER_RULE[order]}.`, 'push appends to the shared out list.', `Moving this one line is the only difference between preorder, inorder and postorder.`, 'The "visit" action of a depth-first walk.'),
    N(lineOf.right, 'Lists the whole right subtree.', `In ${name} the right subtree comes ${order === 'post' ? 'after the left subtree and before the node' : 'last'}.`, 'The call returns once every node under node.right has been handled.', 'The same call as for the left side; only the child differs.', 'Walking into the second subtree.'),
    N(17, 'Starts the walk at the root.', 'The whole tree is the subtree under the root.', 'An empty tree passes null and visit returns at once.', 'No special case for an empty tree is needed, thanks to the base case.', 'Kicking off a recursive helper.'),
    N(18, 'Returns the collected values.', `Every call has returned, so every node has been recorded in ${name}.`, 'An empty tree gives [].', 'Returning the shared array avoids building a new one.', 'The end of a recursive traversal.'),
  ];
  return {
    key: 'brute',
    name: 'Recursion',
    idea: `Write ${name} exactly as its rule reads: ${ORDER_RULE[order]}, with a function that calls itself on each child. Linear time, but the call stack grows as deep as the tree and the language, not you, holds the path back up.`,
    listing,
    syntaxLines: [BUILD_BRACE, 16, 19],
    notes,
    complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is visited once and each null child costs one quick call. The call stack holds one frame per level on the current path, so it grows to the height h (n for a chain).' },
    run({ tree }, t) {
      const w = traceBuild(t, tree);
      const out: number[] = [];
      const frames: number[] = [];
      const visitedIds: number[] = [];
      const pic = (current: number | null) => w.viz({ current, visited: visitedIds, waiting: [...frames].reverse(), output: row(out) });
      t.emit('init', 10, 'out starts empty; values will be added in visiting order.', pic(null), [['out', []]]);
      t.emit('define', 11, `visit(node) is defined: it lists one subtree in ${name}.`, pic(null));
      t.emit('call', 17, `Call visit on the root, ${w.label(w.root)}. The waiting row shows the call stack, innermost call first.`, pic(w.root));
      const visit = (id: number | null) => {
        if (id === null) {
          t.emit('base', 12, 'visit(null): an empty subtree has nothing to list, so this call returns.', pic(frames[frames.length - 1] ?? null));
          return;
        }
        frames.push(id);
        t.emit('enter', 12, `visit(${w.label(id)}): not null, so its subtree gets listed.`, pic(id), [['node', w.val(id)]]);
        for (const line of [13, 14, 15]) {
          if (line === lineOf.push) {
            out.push(w.val(id));
            visitedIds.push(id);
            t.emit('record', line, `Record ${S(w.val(id))}; out is now ${fmtList(out)}.`, pic(id), [['out', [...out]]]);
          } else {
            const child = line === lineOf.left ? w.left(id) : w.right(id);
            const side = line === lineOf.left ? 'left' : 'right';
            t.emit('recurse', line, `From ${w.label(id)}, list the ${side} subtree: call visit(${w.label(child)}).`, pic(id), [['node', w.val(id)]]);
            visit(child);
          }
        }
        frames.pop();
      };
      visit(w.root);
      t.emit('return', 18, out.length === 0 ? 'Return [] — the tree has no nodes.' : `Return ${fmtList(out)}, the ${name} of the tree.`, pic(null), [['answer', [...out]]]);
      return out;
    },
  };
}

/** Independent check: the order straight from its rule on real node objects. */
function orderOracle(root: TreeNode | null, order: Order): Out {
  if (root === null) return [];
  const l = orderOracle(root.left, order);
  const r = orderOracle(root.right, order);
  return order === 'pre' ? [root.val, ...l, ...r] : order === 'in' ? [...l, root.val, ...r] : [...l, ...r, root.val];
}

// ───────────────────────────── 312 Inorder ─────────────────────────────

/** The ids on a stack of nodes, top first. */
const topFirst = (stack: ReadonlyArray<number>) => [...stack].reverse();

export const treeInorder: AlgorithmDef<TreeIn, Out> = {
  id: 'tree-inorder',
  title: 'Inorder traversal',
  source: credit(32, 'Inorder Traversal', 312, 'inorder-traversal'),
  family: 'tree',
  catalogueIds: ['t0032'],
  optimalName: 'Explicit stack',
  approaches: [recursiveApproach('in')],
  ...treeInput,
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  const stack = [];
  let node = root;
  while (node !== null || stack.length > 0) {
    if (node !== null) {
      stack.push(node);
      node = node.left;
    } else {
      node = stack.pop();
      out.push(node.val);
      node = node.right;
    }
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 17, 21, 22, 24],
  notes: [
    fnNote('lists the tree’s values in inorder (left subtree, node, right subtree) without recursion'),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', 'Values are appended in the order the walk visits them.', 'An array that grows with push.', 'The same list the recursive version fills.', 'Collecting the output of a traversal.'),
    N(11, 'Creates the stack of nodes whose left side is still being explored.', 'After finishing a left subtree, the walk must return to its parent; the stack remembers the way back.', 'push puts a node on top, pop takes the most recent one back.', 'This is the call stack of the recursive version, made explicit and under your control.', 'Turning any recursion into a loop.'),
    N(12, 'node is where the walk currently stands; it starts at the root.', 'The walk keeps sliding left from here before anything is recorded.', 'node becomes null each time it walks off the bottom of the tree.', 'Keeping a separate "current" pointer is what lets the stack hold only unfinished nodes.', 'Pointer-walking a tree.'),
    N(13, 'Keeps going while there is a node to stand on or one to return to.', 'The walk is over only when it has nowhere to go and nothing to come back to.', 'An empty tree fails this test at once.', 'Testing both conditions avoids a separate empty-tree check.', 'The main loop of iterative inorder.'),
    N(14, 'Checks whether the walk is standing on a real node.', 'A real node means there may be more to the left; null means the left side is exhausted.', 'Two branches: go further left, or come back up.', 'One loop with a branch reads more simply than an inner "go left" loop.', 'Deciding between descending and returning.'),
    N(15, 'Saves the node on the stack before going left.', 'In inorder its value must wait until its whole left subtree is done.', 'The node sits on the stack until the walk comes back to it.', 'Saving the node, not its value, keeps the way to its right child.', 'Remembering a node to revisit later.'),
    N(16, 'Moves to the left child.', 'Inorder begins at the leftmost node, so the walk slides left as far as it can.', 'node may become null, which sends the next pass to the else branch.', 'Going left first is exactly the "left subtree first" rule.', 'Finding the leftmost node of a subtree.'),
    N(18, 'Comes back up to the most recently saved node.', 'Its left subtree is now completely listed, so it is the next value in inorder.', 'pop removes the top of the stack and returns it.', 'The stack gives the nearest unfinished ancestor, exactly what recursion would return to.', 'Returning from a subtree without recursion.'),
    N(19, 'Records the node’s value.', 'Left subtree done, so the node comes next.', 'push appends to out.', 'Recording on the way back up, not on the way down, is what makes this inorder.', 'The visit step of inorder.'),
    N(20, 'Moves on to the right subtree.', 'The right subtree is the last part of this node’s turn.', 'If there is no right child, node is null and the next pass pops again.', 'No need to push anything for the right side: the node itself is finished.', 'Continuing an inorder walk.'),
    N(23, 'Returns the values in inorder.', 'The stack is empty and node is null, so every node has been recorded.', 'An empty tree gives [].', 'Returning the list directly, as the recursive version does.', 'The end of an iterative traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is pushed once and popped once. The stack holds the unfinished ancestors on the current path, at most the height h. (Morris traversal, later in the sheet, gets this to O(1) extra space by threading the tree.)' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const out: number[] = [];
    const visited: number[] = [];
    const stack: number[] = [];
    let node: number | null = w.root;
    const pic = () => w.viz({ current: node, visited, waiting: topFirst(stack), output: row(out) });
    const st = () => stack.map((id) => w.val(id));
    t.emit('init', 10, 'out starts empty; values will be added in inorder.', pic(), [['out', []]]);
    t.emit('stack', 11, 'The stack starts empty. The waiting row shows it, top first.', pic(), [['stack', []]]);
    t.emit('start', 12, `node starts at the root, ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
    for (;;) {
      const go = node !== null || stack.length > 0;
      t.emit('check', 13, go ? (node !== null ? `Standing on ${w.label(node)}, so keep going.` : `node is null but the stack still holds [${st().join(', ')}], so keep going.`) : 'node is null and the stack is empty: the walk is complete.', pic(), [['stack', st()]]);
      if (!go) break;
      t.emit('test', 14, node !== null ? `${w.label(node)} is real: save it and go further left.` : 'node is null: the left side is finished, so come back up.', pic());
      if (node !== null) {
        stack.push(node);
        t.emit('push', 15, `Push ${w.label(node)}; the stack is [${st().reverse().join(', ')}] (top first).`, pic(), [['stack', st()]]);
        const from: number = node;
        node = w.left(node);
        t.emit('left', 16, `Move left from ${w.label(from)} to ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      } else {
        node = stack.pop() ?? null;
        t.emit('pop', 18, `Pop ${w.label(node)}: its left subtree is finished.`, pic(), [['stack', st()]]);
        out.push(w.val(node));
        if (node !== null) visited.push(node);
        t.emit('record', 19, `Record ${S(w.val(node))}; out is now ${fmtList(out)}.`, pic(), [['out', [...out]]]);
        const from: number | null = node;
        node = w.right(node);
        t.emit('right', 20, `Move to the right child of ${w.label(from)}: ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      }
    }
    t.emit('return', 23, out.length === 0 ? 'Return [] — the tree has no nodes.' : `Return ${fmtList(out)}, the inorder of the tree.`, pic(), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ tree }) => orderOracle(rootOf(tree), 'in'),
  format: fmtList,
  teaching: {
    statement: 'Given a binary tree, list its values in inorder: for every node, first everything in its left subtree, then the node itself, then everything in its right subtree.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 4, 7, -2, null, 5. Write null alone for an empty tree.',
    outputFormat: 'The values in inorder, as one list. An empty tree gives [].',
    intuition: 'Slide as far left as you can, saving each node you pass. When you fall off, the most recently saved node is next: record it, then do the same from its right child.',
    bruteForce: 'A recursive function: visit(left), record the node, visit(right). O(n) time and O(h) stack, with the call stack hidden inside the language.',
    optimal: 'The same walk with your own stack: push while going left, pop and record when you cannot, then turn right. O(n) time, O(h) space, no recursion limit to worry about.',
    edgeCases: ['An empty tree gives [].', 'A single node gives a list with just that value.', 'A tree leaning left fills the stack with every node before recording anything.'],
    mistakes: ['Recording the node when it is pushed, which gives preorder instead of inorder.', 'Pushing the right child onto the stack as well, which records it before its own left subtree.', 'Stopping when the stack is empty while node still points at a right subtree.'],
    hints: ['Where is the very first value of inorder?', 'After finishing a left subtree, how do you get back to its parent?', 'Once a node is recorded, which part of the tree is left for it?'],
    interview: 'Give the recursive version first, then convert it to an explicit stack and say why (deep trees, control over the walk). Mention Morris traversal for O(1) extra space.',
  },
  examples: orderExamples,
};

// ───────────────────────────── 313 Preorder ─────────────────────────────

export const treePreorder: AlgorithmDef<TreeIn, Out> = {
  id: 'tree-preorder',
  title: 'Preorder traversal',
  source: credit(42, 'Preorder Traversal', 313, 'preorder-traversal'),
  family: 'tree',
  catalogueIds: ['t0042'],
  optimalName: 'Explicit stack',
  approaches: [recursiveApproach('pre')],
  ...treeInput,
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  if (root === null) return out;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    out.push(node.val);
    if (node.right !== null) stack.push(node.right);
    if (node.left !== null) stack.push(node.left);
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 20],
  notes: [
    fnNote('lists the tree’s values in preorder (node, left subtree, right subtree) without recursion'),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', 'Values are appended in the order nodes come off the stack.', 'An array that grows with push.', 'The same list the recursive version fills.', 'Collecting the output of a traversal.'),
    N(11, 'Returns [] straight away for an empty tree.', 'There is no root to put on the stack, and a null on the stack would crash line 15.', 'Ends the function before the stack is made.', 'An early return keeps null checks out of the loop.', 'Guarding the empty case at the top of a traversal.'),
    N(12, 'Starts the stack holding just the root.', 'The root is the first value of preorder, so it is the first node to come off.', 'The stack holds nodes waiting to be visited; the top is visited next.', 'A stack rather than a queue: last saved, first visited, which keeps the walk going deep.', 'Any iterative depth-first search.'),
    N(13, 'Keeps going while some node is waiting.', 'Each pass visits exactly one node.', 'The loop ends when every node has been popped.', 'A plain while loop; the stack decides the order.', 'The main loop of iterative DFS.'),
    N(14, 'Takes the node on top of the stack.', 'The top is the node preorder should visit next.', 'pop removes and returns the last element pushed.', 'Popping from the end of a JavaScript array is O(1).', 'Choosing the next node in a stack-based walk.'),
    N(15, 'Records the node’s value at once.', 'In preorder the node comes before both of its subtrees.', 'push appends to out.', 'Recording on the way down is what makes this preorder.', 'The visit step of preorder.'),
    N(16, 'Saves the right child first, if there is one.', 'The right subtree must wait until the whole left subtree is done, so it goes lower in the stack.', 'A null child is not pushed, so nothing empty is ever popped.', 'Pushing right before left is the whole trick; the other order gives node, right, left.', 'Ordering work on a stack.'),
    N(17, 'Saves the left child last, so it is on top.', 'The left child is the next value of preorder.', 'It will be popped on the very next pass.', 'The stack reverses the push order, which is why left is pushed second.', 'Making the next pop the one you want.'),
    N(19, 'Returns the values in preorder.', 'The stack is empty, so every node has been recorded.', 'Each node was pushed once and popped once.', 'Returning the list directly, as the recursive version does.', 'The end of an iterative traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is pushed and popped once. The stack holds at most one waiting right child per level of the current path plus the node being expanded, so it stays within about the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const out: number[] = [];
    const visited: number[] = [];
    const stack: number[] = [];
    let current: number | null = null;
    const pic = () => w.viz({ current, visited, waiting: topFirst(stack), output: row(out) });
    const st = () => topFirst(stack).map((id) => w.val(id));
    t.emit('init', 10, 'out starts empty; values will be added in preorder.', pic(), [['out', []]]);
    t.emit('check', 11, w.root === null ? 'The tree is empty: return [] at once.' : `The tree has a root, ${w.label(w.root)}, so the walk can start.`, pic());
    if (w.root === null) return out;
    stack.push(w.root);
    t.emit('stack', 12, `The stack starts as [${S(w.val(w.root))}]. The waiting row shows it, top first.`, pic(), [['stack', st()]]);
    for (;;) {
      t.emit('loop', 13, stack.length > 0 ? `The stack holds [${st().join(', ')}] (top first), so visit the top.` : 'The stack is empty: every node has been visited.', pic(), [['stack', st()]]);
      if (stack.length === 0) break;
      current = stack.pop() ?? null;
      t.emit('pop', 14, `Pop ${w.label(current)} off the top.`, pic(), [['node', w.val(current)], ['stack', st()]]);
      out.push(w.val(current));
      if (current !== null) visited.push(current);
      t.emit('record', 15, `Record ${S(w.val(current))} before its subtrees; out is now ${fmtList(out)}.`, pic(), [['out', [...out]]]);
      const r = w.right(current);
      if (r !== null) {
        stack.push(r);
        t.emit('push', 16, `Push the right child, ${w.label(r)}, to wait under the left one.`, pic(), [['stack', st()]]);
      }
      const l = w.left(current);
      if (l !== null) {
        stack.push(l);
        t.emit('push', 17, `Push the left child, ${w.label(l)}, on top: it is visited next.`, pic(), [['stack', st()]]);
      }
    }
    current = null;
    t.emit('return', 19, `Return ${fmtList(out)}, the preorder of the tree.`, pic(), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ tree }) => orderOracle(rootOf(tree), 'pre'),
  format: fmtList,
  teaching: {
    statement: 'Given a binary tree, list its values in preorder: for every node, first the node itself, then everything in its left subtree, then everything in its right subtree.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 4, 7, -2, null, 5. Write null alone for an empty tree.',
    outputFormat: 'The values in preorder, as one list. An empty tree gives [].',
    intuition: 'A node is recorded the moment you reach it. Keep a stack of nodes still to visit; because the left side must be finished first, push the right child before the left one.',
    bruteForce: 'A recursive function: record the node, visit(left), visit(right). O(n) time and O(h) call stack.',
    optimal: 'A stack that starts with the root: pop, record, push right then left. O(n) time, O(h) space, no recursion.',
    edgeCases: ['An empty tree gives [] (the early return).', 'A single node gives a list with just that value.', 'A tree leaning right never has more than one node waiting on the stack.'],
    mistakes: ['Pushing the left child before the right, which visits the right subtree first.', 'Pushing null children and then reading .val from null.', 'Using a queue instead of a stack, which gives level order.'],
    hints: ['Which value is always first in preorder?', 'If you save both children, which one must come out first?', 'What does a stack do to the order you push things in?'],
    interview: 'Mention that iterative preorder is the simplest iterative traversal, because the node is recorded the moment it is popped; it is also the base of the two-stack postorder.',
  },
  examples: orderExamples,
};

// ───────────────────────────── 314 Postorder ─────────────────────────────

const postTwoStacks: Approach<TreeIn, Out> = {
  key: 'better',
  name: 'Two stacks',
  idea: 'Walk the tree in "node, right, left" order with one stack, piling each node onto a second stack. Read backwards, that pile is "left, right, node": postorder. Linear time, but the second stack holds every node, so the memory is O(n) instead of O(h).',
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  if (root === null) return out;
  const s1 = [root];
  const s2 = [];
  while (s1.length > 0) {
    const node = s1.pop();
    s2.push(node);
    if (node.left !== null) s1.push(node.left);
    if (node.right !== null) s1.push(node.right);
  }
  while (s2.length > 0) {
    out.push(s2.pop().val);
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 19, 22, 24],
  notes: [
    fnNote('lists the tree’s values in postorder using two stacks'),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', 'It is filled at the very end, by emptying the second stack.', 'An array that grows with push.', 'The same list the recursive version fills.', 'Collecting the output of a traversal.'),
    N(11, 'Returns [] straight away for an empty tree.', 'There is no root to put on the first stack.', 'Ends the function before either stack is made.', 'An early return keeps null checks out of the loops.', 'Guarding the empty case at the top of a traversal.'),
    N(12, 'Starts the first stack, s1, with the root.', 's1 drives a walk in node, right, left order.', 'Nodes are popped from s1 and expanded one at a time.', 'This is preorder with the children swapped, which is easy to do with one stack.', 'Iterative depth-first walks.'),
    N(13, 'Creates the second stack, s2, empty.', 'Every node popped from s1 is piled here; read top-down, the pile is postorder.', 'Nodes only ever go in during the first loop and come out in the second.', 'A stack reverses order for free; an array reversed at the end would work the same.', 'Reversing a sequence produced by another walk.'),
    N(14, 'Keeps going while s1 has nodes to expand.', 'Each pass moves exactly one node from s1 to s2.', 'Ends once every node has been moved.', 'A plain while loop; s1 decides the order.', 'The first phase of the two-stack method.'),
    N(15, 'Takes the node on top of s1.', 'This is the next node in node, right, left order.', 'pop removes and returns the last element pushed.', 'Popping from the end of an array is O(1).', 'Choosing the next node in a stack-based walk.'),
    N(16, 'Piles the node onto s2.', 'Nodes reach s2 in node, right, left order, so they leave it in left, right, node order.', 'push puts it on top of s2.', 'Recording into a second stack instead of out is what delays every node until after its children.', 'Building a reversed order on the fly.'),
    N(17, 'Saves the left child on s1, if there is one.', 'It must come off s1 after the right child, so it goes in first.', 'Null children are skipped.', 'The mirror of iterative preorder, which pushes right first.', 'Ordering work on a stack.'),
    N(18, 'Saves the right child on s1, on top.', 'The walk on s1 goes node, right, left, so the right child is next.', 'It will be popped on the very next pass.', 'Pushing right last is what makes the reversed pile come out as postorder.', 'Making the next pop the one you want.'),
    N(20, 'Empties s2 from the top.', 'The top of s2 is the first value of postorder.', 'The loop ends when s2 is empty.', 'Reading the pile top-down is the reversal step.', 'Draining a stack into a list.'),
    N(21, 'Records the value of the node on top of s2.', 'Popping s2 gives left, right, node order: exactly postorder.', 'pop returns the node, .val reads its value, push appends it to out.', 'One line keeps the drain short; two lines would read the same.', 'Producing output from a reversed pile.'),
    N(23, 'Returns the values in postorder.', 'Both stacks are empty, so every node has been recorded.', 'Each node passed through both stacks once.', 'Returning the list directly.', 'The end of a two-stack postorder.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every node goes through s1 and s2 once. s2 ends up holding all n nodes before it is drained, so the memory is O(n) even for a balanced tree.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const out: number[] = [];
    const s1: number[] = [];
    const s2: number[] = [];
    let current: number | null = null;
    const pic = () => w.viz({ current, visited: s2, waiting: topFirst(s1), output: row(out) });
    const vals = (s: ReadonlyArray<number>) => topFirst(s).map((id) => w.val(id));
    t.emit('init', 10, 'out starts empty; it is filled only at the end.', pic(), [['out', []]]);
    t.emit('check', 11, w.root === null ? 'The tree is empty: return [] at once.' : `The tree has a root, ${w.label(w.root)}, so the walk can start.`, pic());
    if (w.root === null) return out;
    s1.push(w.root);
    t.emit('s1', 12, `s1 starts as [${S(w.val(w.root))}]. The waiting row shows s1, top first.`, pic(), [['s1', vals(s1)]]);
    t.emit('s2', 13, 's2 starts empty; nodes piled on it are shown as done.', pic(), [['s2', []]]);
    for (;;) {
      t.emit('loop', 14, s1.length > 0 ? `s1 holds [${vals(s1).join(', ')}] (top first): move the top to s2.` : 's1 is empty: every node is now piled on s2.', pic(), [['s1', vals(s1)]]);
      if (s1.length === 0) break;
      current = s1.pop() ?? null;
      t.emit('pop', 15, `Pop ${w.label(current)} from s1.`, pic(), [['node', w.val(current)]]);
      if (current !== null) s2.push(current);
      t.emit('pile', 16, `Pile ${w.label(current)} onto s2, which is now [${vals(s2).join(', ')}] (top first).`, pic(), [['s2', vals(s2)]]);
      const l = w.left(current);
      if (l !== null) {
        s1.push(l);
        t.emit('push', 17, `Push the left child, ${w.label(l)}, onto s1 first.`, pic(), [['s1', vals(s1)]]);
      }
      const r = w.right(current);
      if (r !== null) {
        s1.push(r);
        t.emit('push', 18, `Push the right child, ${w.label(r)}, onto s1 on top.`, pic(), [['s1', vals(s1)]]);
      }
    }
    current = null;
    for (;;) {
      t.emit('drain', 20, s2.length > 0 ? `s2 still holds [${vals(s2).join(', ')}] (top first).` : 's2 is empty: out holds every value.', pic(), [['s2', vals(s2)]]);
      if (s2.length === 0) break;
      const id = s2.pop() ?? null;
      out.push(w.val(id));
      t.emit('record', 21, `Pop ${w.label(id)} from s2 and record it; out is now ${fmtList(out)}.`, pic(), [['out', [...out]]]);
    }
    t.emit('return', 23, `Return ${fmtList(out)}, the postorder of the tree.`, pic(), [['answer', [...out]]]);
    return out;
  },
};

export const treePostorder: AlgorithmDef<TreeIn, Out> = {
  id: 'tree-postorder',
  title: 'Postorder traversal',
  source: credit(168, 'Postorder Traversal', 314, 'postorder-traversal'),
  family: 'tree',
  catalogueIds: ['t0168'],
  optimalName: 'One stack and a last-visited pointer',
  approaches: [recursiveApproach('post'), postTwoStacks],
  ...treeInput,
  listing: solveFn(
    'tree',
    BUILD,
    `  const out = [];
  const stack = [];
  let node = root;
  let last = null;
  while (node !== null || stack.length > 0) {
    if (node !== null) {
      stack.push(node);
      node = node.left;
    } else {
      const top = stack[stack.length - 1];
      if (top.right !== null && top.right !== last) {
        node = top.right;
      } else {
        out.push(top.val);
        last = stack.pop();
      }
    }
  }
  return out;`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 22, 25, 26, 27, 29],
  notes: [
    fnNote('lists the tree’s values in postorder (left subtree, right subtree, node) with one stack'),
    ...buildNotes(2),
    N(10, 'Starts the answer list, empty.', 'Values are appended in the order nodes are finished.', 'An array that grows with push.', 'The same list the recursive version fills.', 'Collecting the output of a traversal.'),
    N(11, 'Creates the stack of nodes that are not finished yet.', 'A node can only be recorded after both of its subtrees; until then it waits here.', 'The top is always the deepest unfinished node on the current path.', 'This is the recursive call stack, made explicit.', 'Turning a recursion into a loop.'),
    N(12, 'node is where the walk stands; it starts at the root.', 'The walk first slides left, saving every node it passes.', 'node becomes null when it walks off the bottom of the tree.', 'Keeping a separate current pointer lets the stack hold only unfinished nodes.', 'Pointer-walking a tree.'),
    N(13, 'last remembers the node recorded most recently.', 'Coming back to a node, the walk must know whether its right subtree is already done.', 'If last is the node’s right child, that subtree has just been finished.', 'One pointer replaces a "visited" flag on every node.', 'Telling "coming up from the left" apart from "coming up from the right".'),
    N(14, 'Keeps going while there is a node to stand on or one waiting.', 'The walk ends only when nothing is left unfinished.', 'An empty tree fails this test at once.', 'Testing both conditions avoids a separate empty-tree check.', 'The main loop of iterative postorder.'),
    N(15, 'Checks whether the walk is standing on a real node.', 'A real node may have a left subtree to explore first.', 'Two branches: go further left, or deal with the top of the stack.', 'One loop with a branch keeps the steps easy to follow.', 'Deciding between descending and returning.'),
    N(16, 'Saves the node before going left.', 'Its value must wait until both subtrees are done.', 'It stays on the stack until it is recorded.', 'Saving the node, not its value, keeps the way to its right child.', 'Remembering a node to finish later.'),
    N(17, 'Moves to the left child.', 'Postorder starts with the left subtree.', 'node may become null, which sends the next pass to the else branch.', 'Sliding left first is the "left subtree first" rule.', 'Finding the leftmost node of a subtree.'),
    N(19, 'Looks at the top of the stack without removing it.', 'The top node’s left side is done; whether it can be recorded depends on its right side.', 'Reading the last element leaves the stack unchanged.', 'Peeking instead of popping, because the node may need to stay.', 'Inspecting a stack before deciding.'),
    N(20, 'Asks: is there a right subtree that has not been walked yet?', 'If so, it must be finished before this node is recorded.', 'A right child equal to last means the walk has just come back from it.', 'Comparing with last avoids walking the right subtree twice.', 'The key test of one-stack postorder.'),
    N(21, 'Goes down into the right subtree.', 'Its nodes all come before the top node in postorder.', 'The next pass will push it and slide left inside it.', 'The top node stays on the stack, still unfinished.', 'Continuing a walk into the second subtree.'),
    N(23, 'Records the top node’s value.', 'Both its subtrees are finished, so postorder says it comes now.', 'push appends to out.', 'Recording on the final visit is what makes this postorder.', 'The visit step of postorder.'),
    N(24, 'Removes the finished node and remembers it as last.', 'Its parent will check last to see that this side is done.', 'pop returns the node, which is stored in last; node stays null.', 'Keeping node null makes the next pass look at the parent.', 'Finishing a node and returning to its parent.'),
    N(28, 'Returns the values in postorder.', 'The stack is empty and node is null, so every node has been recorded.', 'An empty tree gives [].', 'Returning the list directly.', 'The end of an iterative traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is pushed once, peeked a few times and popped once. The stack only holds the unfinished nodes on the current path, at most the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const out: number[] = [];
    const visited: number[] = [];
    const stack: number[] = [];
    let node: number | null = w.root;
    let last: number | null = null;
    const pic = () => w.viz({ current: node ?? stack[stack.length - 1] ?? null, visited, waiting: topFirst(stack), output: row(out) });
    const st = () => topFirst(stack).map((id) => w.val(id));
    t.emit('init', 10, 'out starts empty; values will be added in postorder.', pic(), [['out', []]]);
    t.emit('stack', 11, 'The stack starts empty. The waiting row shows it, top first.', pic(), [['stack', []]]);
    t.emit('start', 12, `node starts at the root, ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
    t.emit('last', 13, 'last = null: nothing has been recorded yet.', pic(), [['last', null]]);
    for (;;) {
      const go = node !== null || stack.length > 0;
      t.emit('check', 14, go ? (node !== null ? `Standing on ${w.label(node)}, so keep going.` : `node is null but the stack holds [${st().join(', ')}], so keep going.`) : 'node is null and the stack is empty: the walk is complete.', pic(), [['stack', st()]]);
      if (!go) break;
      t.emit('test', 15, node !== null ? `${w.label(node)} is real: save it and go further left.` : 'node is null: look at the top of the stack instead.', pic());
      if (node !== null) {
        stack.push(node);
        t.emit('push', 16, `Push ${w.label(node)}; the stack is [${st().join(', ')}] (top first).`, pic(), [['stack', st()]]);
        const from: number = node;
        node = w.left(node);
        t.emit('left', 17, `Move left from ${w.label(from)} to ${w.label(node)}.`, pic(), [['node', node === null ? null : w.val(node)]]);
      } else {
        const top = stack[stack.length - 1] ?? null;
        t.emit('peek', 19, `The top of the stack is ${w.label(top)}; its left side is finished.`, pic(), [['top', w.val(top)]]);
        const r = w.right(top);
        const goRight = r !== null && r !== last;
        t.emit('test', 20, r === null ? `${w.label(top)} has no right child, so it is ready to record.` : goRight ? `${w.label(top)} has a right child, ${w.label(r)}, not walked yet.` : `The right child ${w.label(r)} is last, the node just finished: the right side is done.`, pic(), [['top', w.val(top)], ['last', last === null ? null : w.val(last)]]);
        if (goRight) {
          node = r;
          t.emit('right', 21, `Go down into the right subtree at ${w.label(node)}.`, pic(), [['node', w.val(node)]]);
        } else {
          out.push(w.val(top));
          if (top !== null) visited.push(top);
          t.emit('record', 23, `Both subtrees of ${w.label(top)} are done: record ${S(w.val(top))}; out is now ${fmtList(out)}.`, pic(), [['out', [...out]]]);
          last = stack.pop() ?? null;
          t.emit('pop', 24, `Pop ${w.label(last)} and remember it as last; node stays null.`, pic(), [['last', w.val(last)], ['stack', st()]]);
        }
      }
    }
    t.emit('return', 28, out.length === 0 ? 'Return [] — the tree has no nodes.' : `Return ${fmtList(out)}, the postorder of the tree.`, pic(), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ tree }) => orderOracle(rootOf(tree), 'post'),
  format: fmtList,
  teaching: {
    statement: 'Given a binary tree, list its values in postorder: for every node, first everything in its left subtree, then everything in its right subtree, and only then the node itself.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 4, 7, -2, null, 5. Write null alone for an empty tree.',
    outputFormat: 'The values in postorder, as one list. An empty tree gives [].',
    intuition: 'A node is finished only after both children are. Slide left saving nodes; when you come back to a node, go right if its right side is still unwalked, otherwise record it. One pointer to the last recorded node tells the two cases apart.',
    bruteForce: 'Recursion: visit(left), visit(right), record. O(n) time, O(h) call stack. A middle step uses two stacks: walk node, right, left and read the pile backwards, which costs O(n) memory.',
    optimal: 'One stack plus a last-recorded pointer: push while going left; at the top, go right if that subtree is new, else record and pop. O(n) time, O(h) space.',
    edgeCases: ['An empty tree gives [].', 'A single node gives a list with just that value.', 'A node whose only child is on the right: it must not be recorded until that child is.'],
    mistakes: ['Popping the top before checking its right side, which loses the node.', 'Forgetting last, so the walk goes back into a finished right subtree forever.', 'Reversing preorder (node, left, right) instead of (node, right, left), which gives the wrong order.'],
    hints: ['When you come back to a node, how do you know whether you came from the left or the right?', 'What single extra variable would answer that?', 'Two stacks: what order do you get if you reverse "node, right, left"?'],
    interview: 'Show recursion, then the two-stack trick as the easy iterative version, then the one-stack version and explain the last pointer. Say that postorder is the natural order for freeing a tree or computing heights.',
  },
  examples: orderExamples,
};

// ───────────────────────────── 316 All three orders in one pass ─────────────────────────────

type Three = number[][];
const fmtThree = (o: Three) => `[${o.map((l) => fmtList(l)).join(', ')}]`;

const allThreeSeparate: Approach<TreeIn, Three> = {
  key: 'brute',
  name: 'Three separate traversals',
  idea: 'Write the three recursive traversals one after another and run each on the whole tree. Simple and still O(n), but the tree is walked three times and each walk makes its own 2n + 1 calls.',
  listing: solveFn(
    'tree',
    BUILD,
    `  const pre = [];
  const ino = [];
  const post = [];
  function preorder(node) {
    if (node === null) return;
    pre.push(node.val);
    preorder(node.left);
    preorder(node.right);
  }
  function inorder(node) {
    if (node === null) return;
    inorder(node.left);
    ino.push(node.val);
    inorder(node.right);
  }
  function postorder(node) {
    if (node === null) return;
    postorder(node.left);
    postorder(node.right);
    post.push(node.val);
  }
  preorder(root);
  inorder(root);
  postorder(root);
  return [ino, pre, post];`,
  ),
  syntaxLines: [BUILD_BRACE, 18, 24, 30, 35],
  notes: [
    fnNote('returns the inorder, preorder and postorder lists of the tree by three separate walks'),
    ...buildNotes(2),
    N(10, 'Starts the preorder list, empty.', 'Each order gets its own list, filled by its own walk.', 'An array that the preorder function appends to.', 'Three named lists keep the three answers apart.', 'Collecting several results at once.'),
    N(11, 'Starts the inorder list, empty.', 'The inorder walk appends here.', 'Named ino because "in" is a reserved word in JavaScript.', 'A separate list per order, as above.', 'Collecting several results at once.'),
    N(12, 'Starts the postorder list, empty.', 'The postorder walk appends here.', 'An array that the postorder function appends to.', 'A separate list per order, as above.', 'Collecting several results at once.'),
    N(13, 'Defines preorder: node first, then left, then right.', 'The first of the three walks.', 'A recursive helper that appends to pre.', 'Plain recursion is the clearest form of each order.', 'Writing a depth-first walk.'),
    N(14, 'Stops the preorder walk at an empty subtree.', 'A null child has nothing to list.', 'Returning at once ends this branch.', 'The base case every recursive walk needs.', 'The base case of a tree recursion.'),
    N(15, 'Records the node before its subtrees.', 'That is what makes it preorder.', 'push appends to pre.', 'Recording on the way down.', 'The visit step of preorder.'),
    N(16, 'Walks the left subtree in preorder.', 'Left comes before right in all three orders.', 'The call returns when the left subtree is done.', 'Recursion keeps the way back on the call stack.', 'Descending into a child.'),
    N(17, 'Walks the right subtree in preorder.', 'Right comes last in preorder.', 'The call returns when the right subtree is done.', 'Same call as for the left side.', 'Descending into the second child.'),
    N(19, 'Defines inorder: left, then node, then right.', 'The second of the three walks.', 'A recursive helper that appends to ino.', 'The same shape as preorder with the push moved.', 'Writing a depth-first walk.'),
    N(20, 'Stops the inorder walk at an empty subtree.', 'A null child has nothing to list.', 'Returning at once ends this branch.', 'The base case every recursive walk needs.', 'The base case of a tree recursion.'),
    N(21, 'Walks the left subtree in inorder.', 'In inorder the whole left subtree comes before the node.', 'The call returns when the left subtree is done.', 'Recursion keeps the way back on the call stack.', 'Descending into a child.'),
    N(22, 'Records the node between its subtrees.', 'That is what makes it inorder.', 'push appends to ino.', 'Recording on the way between the two children.', 'The visit step of inorder.'),
    N(23, 'Walks the right subtree in inorder.', 'The right subtree comes after the node.', 'The call returns when the right subtree is done.', 'Same call as for the left side.', 'Descending into the second child.'),
    N(25, 'Defines postorder: left, then right, then node.', 'The third of the three walks.', 'A recursive helper that appends to post.', 'The same shape again with the push moved to the end.', 'Writing a depth-first walk.'),
    N(26, 'Stops the postorder walk at an empty subtree.', 'A null child has nothing to list.', 'Returning at once ends this branch.', 'The base case every recursive walk needs.', 'The base case of a tree recursion.'),
    N(27, 'Walks the left subtree in postorder.', 'Both subtrees come before the node in postorder.', 'The call returns when the left subtree is done.', 'Recursion keeps the way back on the call stack.', 'Descending into a child.'),
    N(28, 'Walks the right subtree in postorder.', 'The right subtree is the second part to finish.', 'The call returns when the right subtree is done.', 'Same call as for the left side.', 'Descending into the second child.'),
    N(29, 'Records the node after both subtrees.', 'That is what makes it postorder.', 'push appends to post.', 'Recording on the way back up.', 'The visit step of postorder.'),
    N(31, 'Runs the first walk: preorder of the whole tree.', 'Fills pre completely.', 'An empty tree returns at once and pre stays [].', 'The order of the three calls does not matter; each fills its own list.', 'Calling a recursive helper on the root.'),
    N(32, 'Runs the second walk: inorder of the whole tree.', 'Fills ino completely, visiting every node again.', 'This second pass is the repeated work the one-pass method removes.', 'Running it again is simple but costs another full walk.', 'Calling a recursive helper on the root.'),
    N(33, 'Runs the third walk: postorder of the whole tree.', 'Fills post completely, visiting every node a third time.', 'After this call all three lists are complete.', 'A third full walk, which the one-pass method avoids.', 'Calling a recursive helper on the root.'),
    N(34, 'Returns the three lists: inorder, preorder, postorder.', 'That is the order this problem asks for them in.', 'One array holding the three lists.', 'A fixed order keeps the answer easy to check.', 'Returning several results together.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Three walks of n nodes each (3n visits and about 6n calls in all), so still linear. The call stack is at most the height h; the three lists hold the 3n answers.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const lists = { pre: [] as number[], in: [] as number[], post: [] as number[] };
    const visited: number[] = [];
    const frames: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited, waiting: [...frames].reverse(), output: [lists.in, lists.pre, lists.post] });
    t.emit('init', 10, 'pre starts empty; it collects the preorder.', pic(null), [['pre', []]]);
    t.emit('init', 11, 'ino starts empty; it collects the inorder.', pic(null), [['ino', []]]);
    t.emit('init', 12, 'post starts empty; the picture lists the three as inorder, preorder, postorder.', pic(null), [['post', []]]);
    const plan: ReadonlyArray<{ order: Order; def: number; call: number; name: string; list: string }> = [
      { order: 'pre', def: 13, call: 31, name: 'preorder', list: 'pre' },
      { order: 'in', def: 19, call: 32, name: 'inorder', list: 'ino' },
      { order: 'post', def: 25, call: 33, name: 'postorder', list: 'post' },
    ];
    for (const p of plan) t.emit('define', p.def, `${p.name}(node) is defined; it fills ${p.list}.`, pic(null));
    for (const p of plan) {
      const out = lists[p.order];
      visited.length = 0;
      t.emit('call', p.call, `Walk number ${S(plan.indexOf(p) + 1)} of 3: call ${p.name}(${w.label(w.root)}). The waiting row is the call stack, innermost first.`, pic(w.root));
      const body = visitBody(p.order);
      const walk = (id: number | null) => {
        if (id === null) {
          t.emit('base', p.def + 1, `${p.name}(null): an empty subtree, so this call returns.`, pic(frames[frames.length - 1] ?? null));
          return;
        }
        frames.push(id);
        t.emit('enter', p.def + 1, `${p.name}(${w.label(id)}): not null, so its subtree gets listed.`, pic(id), [['node', w.val(id)]]);
        body.forEach((b, k) => {
          const line = p.def + 2 + k;
          if (b.includes('push')) {
            out.push(w.val(id));
            visited.push(id);
            t.emit('record', line, `Record ${S(w.val(id))} in ${p.list}, now ${fmtList(out)}.`, pic(id), [[p.list, [...out]]]);
          } else {
            const left = b.includes('left');
            const child = left ? w.left(id) : w.right(id);
            t.emit('recurse', line, `From ${w.label(id)}, walk the ${left ? 'left' : 'right'} subtree: ${p.name}(${w.label(child)}).`, pic(id));
            walk(child);
          }
        });
        frames.pop();
      };
      walk(w.root);
    }
    const ans = [lists.in, lists.pre, lists.post];
    t.emit('return', 34, `Return ${fmtThree(ans)}: inorder, preorder, postorder.`, pic(null), [['answer', ans]]);
    return ans;
  },
};

export const treeAllOrders: AlgorithmDef<TreeIn, Three> = {
  id: 'tree-all-orders',
  title: 'Preorder, inorder and postorder in one traversal',
  source: credit(182, 'Pre, Post, Inorder in one traversal', 316, 'pre,-post,-inorder-in-one-traversal'),
  family: 'tree',
  catalogueIds: ['t0182'],
  optimalName: 'One stack of (node, state) pairs',
  approaches: [allThreeSeparate],
  ...treeInput,
  limits: '0–15 nodes, each from -99 to 99. (The original allows up to 100,000 nodes with values from 0 and guarantees at least one; an empty tree is accepted here too.)',
  listing: solveFn(
    'tree',
    BUILD,
    `  const pre = [];
  const ino = [];
  const post = [];
  if (root === null) return [ino, pre, post];
  const stack = [[root, 1]];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const node = top[0];
    if (top[1] === 1) {
      pre.push(node.val);
      top[1] = 2;
      if (node.left !== null) stack.push([node.left, 1]);
    } else if (top[1] === 2) {
      ino.push(node.val);
      top[1] = 3;
      if (node.right !== null) stack.push([node.right, 1]);
    } else {
      post.push(node.val);
      stack.pop();
    }
  }
  return [ino, pre, post];`,
  ),
  syntaxLines: [BUILD_BRACE, 26, 29, 30, 32],
  notes: [
    fnNote('returns the inorder, preorder and postorder lists of the tree from a single walk'),
    ...buildNotes(2),
    N(10, 'Starts the preorder list, empty.', 'All three lists fill up during the same walk.', 'An array that grows with push.', 'Three named lists keep the three answers apart.', 'Collecting several results from one pass.'),
    N(11, 'Starts the inorder list, empty.', 'Filled on each node’s second visit.', 'Named ino because "in" is a reserved word in JavaScript.', 'A separate list per order, as above.', 'Collecting several results from one pass.'),
    N(12, 'Starts the postorder list, empty.', 'Filled on each node’s third and last visit.', 'An array that grows with push.', 'A separate list per order, as above.', 'Collecting several results from one pass.'),
    N(13, 'Returns three empty lists for an empty tree.', 'There is no root to put on the stack.', 'The early return keeps the loop free of null checks.', 'Returning the same shape as the normal answer keeps callers simple.', 'Guarding the empty case at the top of a traversal.'),
    N(14, 'Starts the stack with the root in state 1.', 'Every node is met three times; the state says which meeting comes next.', 'Each entry is a pair [node, state]; state 1 means "not visited yet".', 'Storing the state with the node replaces the three separate call sites of recursion.', 'Simulating recursion that does work at several points.'),
    N(15, 'Keeps going while some node is unfinished.', 'A node leaves the stack only after its third visit.', 'The loop ends when the root itself has been finished.', 'A plain while loop; the stack decides the order.', 'The main loop of a state-machine traversal.'),
    N(16, 'Looks at the pair on top of the stack.', 'The top is always the node the walk is currently working on.', 'Reading the last element leaves the stack unchanged.', 'Peeking, because the node usually stays for its next visit.', 'Inspecting a stack before deciding.'),
    N(17, 'Takes the node out of the pair.', 'The branches below read its value and children.', 'top[0] is the node; top[1] is its state.', 'Destructuring would copy the state, but the state must be updated in the pair itself.', 'Working with tuples stored on a stack.'),
    N(18, 'First visit: the node has just been reached.', 'Arriving at a node is exactly when preorder records it.', 'Only state 1 enters this branch.', 'Checking states in order 1, 2, 3 mirrors the three points of a recursive call.', 'Doing work on the way down.'),
    N(19, 'Records the node in preorder.', 'Preorder lists a node before either subtree.', 'push appends to pre.', 'This is the line the recursive preorder runs first.', 'The visit step of preorder.'),
    N(20, 'Moves the node on to state 2.', 'Next time it is on top, its left subtree will be finished.', 'The pair is changed in place, so the stack sees the new state.', 'Changing the pair avoids popping and pushing it again.', 'Advancing a state machine.'),
    N(21, 'Goes into the left subtree, if there is one.', 'The left subtree must be finished before the node’s second visit.', 'The child is pushed in state 1 and so is handled next.', 'Skipping null children saves a pointless push and pop.', 'Descending without recursion.'),
    N(22, 'Second visit: the left subtree is finished.', 'Coming back from the left is exactly when inorder records a node.', 'Only state 2 enters this branch.', 'An else-if chain makes the three visits mutually exclusive.', 'Doing work between two subtrees.'),
    N(23, 'Records the node in inorder.', 'Inorder lists a node between its subtrees.', 'push appends to ino.', 'This is the line the recursive inorder runs in the middle.', 'The visit step of inorder.'),
    N(24, 'Moves the node on to state 3.', 'Next time it is on top, its right subtree will be finished.', 'The pair is changed in place.', 'Same in-place update as for state 2.', 'Advancing a state machine.'),
    N(25, 'Goes into the right subtree, if there is one.', 'The right subtree must be finished before the node’s third visit.', 'The child is pushed in state 1.', 'Skipping null children, as on the left.', 'Descending into the second child.'),
    N(27, 'Third visit: both subtrees are finished; record in postorder.', 'Postorder lists a node after both subtrees.', 'push appends to post.', 'This is the line the recursive postorder runs last.', 'The visit step of postorder.'),
    N(28, 'Removes the finished node from the stack.', 'Nothing is left to do for it; its parent is now on top.', 'pop drops the pair.', 'Popping only now is what keeps the node around for three visits.', 'Returning to the parent without recursion.'),
    N(31, 'Returns the three lists: inorder, preorder, postorder.', 'Every node has had its three visits, so all three lists are complete.', 'One array holding the three lists.', 'The same answer shape as the three-walk version.', 'Returning several results together.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is pushed once, sits on top three times and is popped once: 3n steps in one walk. The stack holds the unfinished nodes on the current path, at most the height h.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const pre: number[] = [];
    const ino: number[] = [];
    const post: number[] = [];
    const visited: number[] = [];
    const stack: Array<[number, number]> = [];
    let current: number | null = null;
    const pic = () => w.viz({ current, visited, waiting: topFirst(stack.map((p) => p[0])), output: [ino, pre, post] });
    const st = () => topFirst(stack.map((p) => p[0])).map((id, k) => `${S(w.val(id))}:${S(stack[stack.length - 1 - k]?.[1] ?? 0)}`);
    t.emit('init', 10, 'pre starts empty; it collects the preorder.', pic(), [['pre', []]]);
    t.emit('init', 11, 'ino starts empty; it collects the inorder.', pic(), [['ino', []]]);
    t.emit('init', 12, 'post starts empty; the picture lists the three as inorder, preorder, postorder.', pic(), [['post', []]]);
    t.emit('check', 13, w.root === null ? 'The tree is empty: return [[], [], []] at once.' : `The tree has a root, ${w.label(w.root)}, so the walk can start.`, pic());
    if (w.root === null) return [ino, pre, post];
    stack.push([w.root, 1]);
    t.emit('stack', 14, `The stack starts as [${S(w.val(w.root))} in state 1]. The waiting row shows it, top first.`, pic(), [['stack', st()]]);
    for (;;) {
      t.emit('loop', 15, stack.length > 0 ? `The stack holds ${S(stack.length)} unfinished node(s), shown value:state, top first: ${st().join(', ')}.` : 'The stack is empty: every node has had all three visits.', pic(), [['stack', st()]]);
      if (stack.length === 0) break;
      const top: [number, number] = stack[stack.length - 1] ?? [0, 3];
      current = top[0];
      t.emit('peek', 16, `The top pair is ${w.label(current)} in state ${S(top[1])}.`, pic(), [['state', top[1]]]);
      t.emit('node', 17, `node = ${w.label(current)}.`, pic(), [['node', w.val(current)]]);
      t.emit('test', 18, top[1] === 1 ? 'State 1: the first visit, on the way down.' : `State ${S(top[1])}, not 1: this is not the first visit.`, pic(), [['state', top[1]]]);
      if (top[1] === 1) {
        pre.push(w.val(current));
        t.emit('pre', 19, `Record ${S(w.val(current))} in preorder: ${fmtList(pre)}.`, pic(), [['pre', [...pre]]]);
        top[1] = 2;
        t.emit('state', 20, `${w.label(current)} moves to state 2: next time, its left side is done.`, pic(), [['state', 2]]);
        const l = w.left(current);
        t.emit('left', 21, l === null ? `${w.label(current)} has no left child, so nothing is pushed.` : `Push ${w.label(l)} in state 1: its subtree comes next.`, pic(), [['stack', st()]]);
        if (l !== null) stack.push([l, 1]);
        continue;
      }
      t.emit('test', 22, top[1] === 2 ? 'State 2: the left subtree is finished.' : 'State 3: both subtrees are finished.', pic(), [['state', top[1]]]);
      if (top[1] === 2) {
        ino.push(w.val(current));
        t.emit('in', 23, `Record ${S(w.val(current))} in inorder: ${fmtList(ino)}.`, pic(), [['ino', [...ino]]]);
        top[1] = 3;
        t.emit('state', 24, `${w.label(current)} moves to state 3: next time, its right side is done.`, pic(), [['state', 3]]);
        const r = w.right(current);
        t.emit('right', 25, r === null ? `${w.label(current)} has no right child, so nothing is pushed.` : `Push ${w.label(r)} in state 1: its subtree comes next.`, pic(), [['stack', st()]]);
        if (r !== null) stack.push([r, 1]);
        continue;
      }
      post.push(w.val(current));
      visited.push(current);
      t.emit('post', 27, `Record ${S(w.val(current))} in postorder: ${fmtList(post)}.`, pic(), [['post', [...post]]]);
      stack.pop();
      t.emit('pop', 28, `${w.label(current)} is finished and leaves the stack.`, pic(), [['stack', st()]]);
    }
    current = null;
    const ans = [ino, pre, post];
    t.emit('return', 31, `Return ${fmtThree(ans)}: inorder, preorder, postorder.`, pic(), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => {
    const root = rootOf(tree);
    return [orderOracle(root, 'in'), orderOracle(root, 'pre'), orderOracle(root, 'post')];
  },
  format: fmtThree,
  teaching: {
    statement: 'Given a binary tree, return its inorder, preorder and postorder lists, in that order, while walking the tree only once.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 4, 7, -2, null, 5. Write null alone for an empty tree.',
    outputFormat: 'Three lists: [inorder, preorder, postorder]. An empty tree gives [[], [], []].',
    intuition: 'A recursive walk meets every node three times: on arrival, after the left subtree, and after the right subtree. Those are exactly the moments preorder, inorder and postorder record it. Keep a state 1, 2 or 3 with each node on a stack and do the right thing at each visit.',
    bruteForce: 'Run the three recursive traversals one after another. Still O(n), but three full walks and three sets of calls.',
    optimal: 'One stack of [node, state] pairs: state 1 records preorder and goes left, state 2 records inorder and goes right, state 3 records postorder and pops. O(n) time, O(h) space, one walk.',
    edgeCases: ['An empty tree gives [[], [], []].', 'A single node gives the same one-value list three times.', 'A node with only a right child: its inorder visit comes straight after its preorder visit.'],
    mistakes: ['Popping a node on its first visit, so it never gets its second and third.', 'Returning the lists in the wrong order; this problem wants inorder first.', 'Copying the state into a local variable and updating the copy instead of the pair on the stack.'],
    hints: ['How many times does a recursive walk pass through each node?', 'Which order records a node at each of those passes?', 'What must a stack entry remember so the next pass knows what to do?'],
    interview: 'Point out that this is recursion simulated by hand: the state is the "return address". The same trick turns any multi-point recursion into a loop.',
  },
  examples: orderExamples,
};

// ───────────────────────────── 317 Maximum depth ─────────────────────────────

const depthByLevels: Approach<TreeIn, number> = {
  key: 'brute',
  name: 'Count the levels with a queue',
  idea: 'Walk the tree level by level with a queue and count how many levels there are. It is also O(n) time, so it is not slower; it is the "brute" here only because it carries a queue and a level loop to answer a question that one line of recursion answers, and its queue can hold a whole level (up to about n/2 nodes).',
  listing: solveFn(
    'tree',
    BUILD,
    `  if (root === null) return 0;
  let depth = 0;
  const queue = [root];
  while (queue.length > 0) {
    const size = queue.length;
    for (let k = 0; k < size; k++) {
      const node = queue.shift();
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    depth++;
  }
  return depth;`,
  ),
  syntaxLines: [BUILD_BRACE, 19, 21, 23],
  notes: [
    fnNote('counts the levels of the tree with a breadth-first walk'),
    ...buildNotes(2),
    N(10, 'Returns 0 for an empty tree.', 'A tree with no nodes has no levels, and the queue cannot start from null.', 'Ends the function before the queue is made.', 'An early return keeps null checks out of the loop.', 'Guarding the empty case at the top of a traversal.'),
    N(11, 'depth counts the levels finished so far.', 'The answer is the number of levels, which is the number of nodes on the longest root-to-leaf path.', 'It goes up by one after each full level.', 'Counting levels instead of tracking each node’s depth keeps one number, not n.', 'Measuring distance in breadth-first search.'),
    N(12, 'Starts the queue with the root alone.', 'Level 1 is just the root.', 'The queue holds nodes waiting to be visited, oldest first.', 'A queue gives level order; a stack would mix the levels up.', 'Any breadth-first walk.'),
    N(13, 'Repeats while some level is waiting.', 'Each pass of this loop handles exactly one level.', 'Stops once the last level added no children.', 'One outer pass per level is what makes counting levels possible.', 'Level-by-level processing.'),
    N(14, 'Counts the nodes of the current level.', 'At this moment the queue holds exactly one level; children added below belong to the next.', 'The count is taken once, before any children are added.', 'A snapshot of the size instead of storing a depth with each node.', 'Finding where one BFS level ends.'),
    N(15, 'Handles exactly size nodes.', 'Those are the nodes of this level and no more.', 'k counts from 0 to size − 1.', 'Looping until the queue is empty would merge the levels.', 'Processing one BFS layer at a time.'),
    N(16, 'Takes the oldest node from the front of the queue.', 'Front-first keeps the levels in order.', 'shift removes and returns the first element.', 'shift is O(n) on a JavaScript array; a head index avoids that on big trees. At this size it is fine.', 'Dequeuing in any BFS.'),
    N(17, 'Queues the left child, if there is one.', 'It belongs to the next level.', 'Added at the back, after the rest of this level.', 'Null children are skipped so the queue holds only real nodes.', 'Expanding a node in BFS.'),
    N(18, 'Queues the right child, if there is one.', 'It also belongs to the next level.', 'Added at the back, after the left child.', 'Order does not matter for the count, but left then right keeps it level order.', 'Expanding a node in BFS.'),
    N(20, 'Counts the level just finished.', 'Every node of one more level has been handled.', 'depth goes up by one after the inner loop.', 'Counting after the level rather than before keeps depth equal to the levels done.', 'Closing a level in BFS.'),
    N(22, 'Returns the number of levels: the maximum depth.', 'The queue is empty, so the deepest level has been counted.', 'A single node gives 1.', 'The depth counts nodes on the path, not edges, as the problem defines it.', 'The end of a level count.'),
  ],
  complexity: { time: 'O(n)', space: 'O(w)', reason: 'Every node enters and leaves the queue once. The queue holds at most one level plus its children, bounded by the widest level w, which can be about n/2.' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const queue: number[] = [];
    const visited: number[] = [];
    let current: number | null = null;
    let depth = 0;
    const pic = () => w.viz({ current, visited, waiting: queue, output: [[depth]] });
    const q = () => queue.map((id) => w.val(id));
    t.emit('check', 10, w.root === null ? 'The tree is empty: its depth is 0.' : `The tree has a root, ${w.label(w.root)}, so there is at least one level.`, pic());
    if (w.root === null) return 0;
    t.emit('depth', 11, 'depth = 0: no level counted yet. The output row shows depth.', pic(), [['depth', 0]]);
    queue.push(w.root);
    t.emit('queue', 12, `The queue starts as [${S(w.val(w.root))}]. The waiting row shows it, front first.`, pic(), [['queue', q()]]);
    for (;;) {
      t.emit('loop', 13, queue.length > 0 ? `The queue holds [${q().join(', ')}]: another level to count.` : 'The queue is empty: there is no deeper level.', pic(), [['queue', q()]]);
      if (queue.length === 0) break;
      const size = queue.length;
      t.emit('size', 14, `This level has ${S(size)} node(s).`, pic(), [['size', size]]);
      for (let k = 0; ; k++) {
        t.emit('iterate', 15, k < size ? `Node ${S(k + 1)} of ${S(size)} on this level.` : `All ${S(size)} node(s) of this level are done.`, pic(), [['k', k], ['size', size]]);
        if (k >= size) break;
        current = queue.shift() ?? null;
        if (current !== null) visited.push(current);
        t.emit('dequeue', 16, `Take ${w.label(current)} from the front of the queue.`, pic(), [['node', w.val(current)]]);
        const l = w.left(current);
        if (l !== null) {
          queue.push(l);
          t.emit('enqueue', 17, `Queue its left child, ${w.label(l)}, for the next level.`, pic(), [['queue', q()]]);
        }
        const r = w.right(current);
        if (r !== null) {
          queue.push(r);
          t.emit('enqueue', 18, `Queue its right child, ${w.label(r)}, for the next level.`, pic(), [['queue', q()]]);
        }
      }
      current = null;
      depth++;
      t.emit('count', 20, `Level ${S(depth)} is finished: depth = ${S(depth)}.`, pic(), [['depth', depth]]);
    }
    t.emit('return', 22, `Return ${S(depth)}: the tree has ${S(depth)} level(s).`, pic(), [['answer', depth]]);
    return depth;
  },
};

export const treeMaxDepth: AlgorithmDef<TreeIn, number> = {
  id: 'tree-max-depth',
  title: 'Maximum depth of a binary tree',
  source: credit(18, 'Maximum Depth in BT', 317, 'maximum-depth-in-bt'),
  family: 'tree',
  catalogueIds: ['t0018'],
  optimalName: 'Recursion: 1 + the deeper subtree',
  approaches: [depthByLevels],
  ...treeInput,
  limits: '0–15 nodes, each from -99 to 99. (The original allows up to 10,000 nodes with values from 0 and guarantees at least one; an empty tree is accepted here and has depth 0.)',
  listing: solveFn(
    'tree',
    BUILD,
    `  function depth(node) {
    if (node === null) return 0;
    const left = depth(node.left);
    const right = depth(node.right);
    return 1 + Math.max(left, right);
  }
  return depth(root);`,
  ),
  syntaxLines: [BUILD_BRACE, 15, 17],
  notes: [
    fnNote('returns the number of nodes on the longest path from the root down to a leaf'),
    ...buildNotes(2),
    N(10, 'Defines depth, which measures one subtree.', 'The depth of a tree is built from the depths of its two subtrees.', 'depth calls itself on each child and combines the answers.', 'Recursion states the definition directly; a level count with a queue gets the same number with more machinery.', 'Any tree measure built bottom-up: height, size, sums, balance checks.'),
    N(11, 'An empty subtree has depth 0.', 'This is the base case that stops the recursion below every leaf.', 'A leaf then gets 1 + max(0, 0) = 1.', 'Returning 0 for null, not 1 for a leaf, means no special case for leaves.', 'The base case of a bottom-up tree measure.'),
    N(12, 'Measures the left subtree.', 'The deepest path from this node may go left.', 'The call returns the left subtree’s depth.', 'Storing it in a name keeps the combine step readable.', 'Asking a child subtree for its answer.'),
    N(13, 'Measures the right subtree.', 'Or the deepest path may go right.', 'The call returns the right subtree’s depth.', 'Both sides must be measured; there is no way to know in advance which is deeper.', 'Asking the second child for its answer.'),
    N(14, 'Combines: this node plus the deeper side.', 'The longest path down from here takes this node and then the deeper subtree.', 'Math.max picks the larger depth and 1 counts this node.', 'Counting nodes, not edges, as the problem defines depth.', 'The combine step of a postorder computation.'),
    N(16, 'Measures the whole tree from the root.', 'The depth of the tree is the depth of the root’s subtree.', 'An empty tree passes null and gets 0.', 'No separate empty check is needed, thanks to the base case.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(h)', reason: 'Each node is measured once and each null child costs one quick call. The call stack holds one frame per node on the current path, up to the height h (n for a chain, about log n when balanced).' },
  run({ tree }, t) {
    const w: TreeWorld = traceBuild(t, tree);
    const frames: number[] = [];
    const visited: number[] = [];
    const done: number[] = [];
    const pic = (current: number | null) => w.viz({ current, visited, waiting: [...frames].reverse(), output: [done] });
    t.emit('define', 10, 'depth(node) is defined: it measures the subtree under node. The output row lists depths as calls finish.', pic(null));
    const depth = (id: number | null): number => {
      if (id === null) {
        t.emit('base', 11, 'depth(null): an empty subtree has depth 0.', pic(frames[frames.length - 1] ?? null), [['returns', 0]]);
        return 0;
      }
      frames.push(id);
      t.emit('enter', 11, `depth(${w.label(id)}): not empty, so measure both sides. The waiting row is the call stack, innermost first.`, pic(id), [['node', w.val(id)]]);
      t.emit('recurse', 12, `Measure the left subtree of ${w.label(id)}: depth(${w.label(w.left(id))}).`, pic(id));
      const left = depth(w.left(id));
      t.emit('recurse', 13, `Left side of ${w.label(id)} has depth ${S(left)}. Now measure the right: depth(${w.label(w.right(id))}).`, pic(id), [['left', left]]);
      const right = depth(w.right(id));
      const d = 1 + Math.max(left, right);
      frames.pop();
      visited.push(id);
      done.push(d);
      t.emit('combine', 14, `${w.label(id)}: 1 + max(${S(left)}, ${S(right)}) = ${S(d)}.`, pic(id), [['left', left], ['right', right], ['returns', d]]);
      return d;
    };
    t.emit('call', 16, `Measure the whole tree: depth(${w.label(w.root)}).`, pic(w.root));
    const ans = depth(w.root);
    t.emit('return', 16, `Return ${S(ans)}: the longest root-to-leaf path has ${S(ans)} node(s).`, pic(null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ tree }) => {
    // Independent check: walk every node with its distance from the root (explicit stack) and keep the largest.
    const root = rootOf(tree);
    let best = 0;
    const paths: Array<[TreeNode, number]> = root === null ? [] : [[root, 1]];
    for (let top = paths.pop(); top !== undefined; top = paths.pop()) {
      const [n, d] = top;
      best = Math.max(best, d);
      if (n.left !== null) paths.push([n.left, d + 1]);
      if (n.right !== null) paths.push([n.right, d + 1]);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a binary tree, return its maximum depth: the number of nodes on the longest path from the root down to a leaf. An empty tree has depth 0.',
    inputFormat: 'The tree written level by level, with null (or #) for a missing child, e.g. 8, 2, 5, null, null, 6, 1. Write null alone for an empty tree.',
    outputFormat: 'One whole number: the depth, counted in nodes (a single node has depth 1).',
    intuition: 'The deepest path from a node goes through the node and then down its deeper subtree. So the depth of a tree is 1 plus the larger of its two subtrees’ depths, and an empty tree is 0.',
    bruteForce: 'Walk level by level with a queue and count the levels. That is O(n) time too, so it is not slower; it just needs a queue that can hold a whole level and a loop per level.',
    optimal: 'Recursion: depth(null) = 0, depth(node) = 1 + max(depth(left), depth(right)). O(n) time, O(h) call stack, three lines of logic.',
    edgeCases: ['An empty tree has depth 0.', 'A single node has depth 1 (nodes are counted, not edges).', 'A one-sided chain has depth equal to its number of nodes.'],
    mistakes: ['Counting edges instead of nodes, which is off by one.', 'Returning 1 for null, which adds one to every answer.', 'Following only the left child, which misses deeper paths on the right.'],
    hints: ['If you knew the depth of both subtrees, what is the depth of the whole tree?', 'What should an empty subtree return so a leaf comes out as 1?', 'Which traversal order computes a node only after its children?'],
    interview: 'Give the recursion first and say it is postorder: children before the node. Offer the level count as the iterative alternative when recursion depth is a concern; both are O(n).',
  },
  examples: [
    { name: 'Deeper on the right', raw: { tree: '8, 2, 5, null, null, 6, 1, 0' }, why: 'The left child is a leaf, but the right side goes two levels further down: depth 4.' },
    { name: 'Full tree', raw: { tree: '4, 7, -2, 10, 5, 3, 8' }, why: 'Three complete levels: every path has 3 nodes.' },
    { name: 'Zigzag chain', raw: { tree: '6, null, 9, 1, null, null, 2' }, why: 'Four nodes in a bent chain, so the depth is the node count.' },
    { name: 'Single node', raw: { tree: '0' }, why: 'The smallest real tree, with value 0: depth 1.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes: depth 0.' },
  ],
};
