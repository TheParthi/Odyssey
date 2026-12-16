import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** The pairs [id, parent] in the order given; parent -1 marks the root. */
interface In {
  readonly nodes: ReadonlyArray<readonly [number, number]>;
}

const MAX_PAIRS = 9;
const MAX_ID = 99;

function parseNodes(raw: string | undefined): Parsed<In> {
  const text = (raw ?? '').trim();
  if (text === '') return err('nodes', 'Enter the pairs "id parent", e.g. "4 -1, 7 4, 2 7". Parent -1 marks the root.');
  const bad = /[^\d\s,;\-[\]()]/.exec(text);
  if (bad !== null) return err('nodes', `"${bad[0]}" is not allowed: write whole numbers in pairs "id parent".`);
  const nums = (text.match(/-?\d+/g) ?? []).map(Number);
  if (nums.length % 2 !== 0) return err('nodes', `${S(nums.length)} numbers cannot be split into "id parent" pairs: one is missing or extra.`);
  const nodes: Array<readonly [number, number]> = [];
  for (let k = 0; k < nums.length; k += 2) nodes.push([nums[k] ?? 0, nums[k + 1] ?? 0]);
  if (nodes.length === 0) return err('nodes', 'Enter at least one pair "id parent".');
  if (nodes.length > MAX_PAIRS) return err('nodes', `${S(nodes.length)} pairs is over the limit of ${S(MAX_PAIRS)}.`);
  const ids = new Set<number>();
  for (const [id, p] of nodes) {
    if (id < 0 || id > MAX_ID) return err('nodes', `Node id ${S(id)} is outside 0 to ${S(MAX_ID)}.`);
    if (p < -1 || p > MAX_ID) return err('nodes', `Parent ${S(p)} is outside -1 to ${S(MAX_ID)}.`);
    if (ids.has(id)) return err('nodes', `Node id ${S(id)} appears twice; every id must be different.`);
    ids.add(id);
  }
  const roots = nodes.filter(([, p]) => p === -1);
  if (roots.length !== 1) return err('nodes', `Exactly one pair needs parent -1 (the root); found ${S(roots.length)}.`);
  const kids = new Map<number, number>();
  for (const [id, p] of nodes) {
    if (p === -1) continue;
    if (p === id) return err('nodes', `Node ${S(id)} cannot be its own parent.`);
    if (!ids.has(p)) return err('nodes', `Parent ${S(p)} of node ${S(id)} is not one of the listed ids.`);
    const c = (kids.get(p) ?? 0) + 1;
    if (c > 2) return err('nodes', `Node ${S(p)} has more than two children; a binary tree allows two.`);
    kids.set(p, c);
  }
  const parent = new Map(nodes.map(([id, p]) => [id, p] as const));
  for (const [id] of nodes) {
    let at = id;
    for (let steps = 0; at !== -1; steps++) {
      if (steps > nodes.length) return err('nodes', `Following parents up from node ${S(id)} goes round in a loop; the pairs must form one tree.`);
      at = parent.get(at) ?? -1;
    }
  }
  return { ok: true, input: { nodes } };
}

/** The tree drawn from the pairs: children in the order they are listed (first = left). */
function picture(v: Vars, input: In): Viz {
  const shape = new Map<number, { id: number; value: number; left: number | null; right: number | null }>();
  for (const [id] of input.nodes) shape.set(id, { id, value: id, left: null, right: null });
  let root: number | null = null;
  for (const [id, p] of input.nodes) {
    const up = shape.get(p);
    if (up === undefined) root = id;
    else if (up.left === null) up.left = id;
    else up.right = id;
  }
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  const walker = v['walker'];
  const stack = v['stack'];
  const here = input.nodes[i]?.[0] ?? null;
  const waiting = Array.isArray(stack) ? stack.filter((x): x is number => typeof x === 'number').reverse() : [];
  return {
    kind: 'tree',
    nodes: [...shape.values()],
    root,
    current: typeof walker === 'number' && walker >= 0 ? walker : here,
    visited: input.nodes.slice(0, i).map(([id]) => id),
    queue: waiting,
    output: [],
  };
}

const header = solveNote(
  'tells whether the listed order of nodes is a preorder walk of their tree',
  'nodes (pairs [id, parent], in the order to be tested)',
  'A plain function with loops; the order of the pairs is the thing being tested, so it is read front to back.',
  'Validating a serialized tree, such as a depth-first export of a folder tree, before loading it.',
);

const bruteApproach = {
  name: 'Walk up from the previous node every time',
  idea: 'In a preorder walk, the next node is always a child of the node just visited or of one of its ancestors (the walk backs up, then goes down a new branch). So for every pair, climb from the previous node towards the root through the parent links and check that the new node\'s parent is met on the way. Climbing again from scratch for every pair costs up to the tree height each time.',
  watch: ['i', 'want', 'walker', 'parentOf'],
  listing: `function solve({ nodes }) {
  const parentOf = new Map();
  let i = 0;
  let want = 0;
  let walker = 0;
  for (i = 0; i < nodes.length; i++) {
    parentOf.set(nodes[i][0], nodes[i][1]);
  }
  if (nodes[0][1] !== -1) {
    return false;
  }
  for (i = 1; i < nodes.length; i++) {
    want = nodes[i][1];
    walker = nodes[i - 1][0];
    while (walker !== -1 && walker !== want) {
      walker = parentOf.get(walker);
    }
    if (walker === -1) {
      return false;
    }
  }
  return true;
}`,
  notes: [
    header,
    N(2, 'Creates a map from each node id to its parent id.', 'Climbing towards the root needs the parent of any node in one lookup.', 'A Map keyed by id; filled by the loop just below.', 'An array indexed by id also works because ids are small whole numbers.', 'Any time a tree is given as child-to-parent links.'),
    N(3, 'Declares i, the position of the pair being checked.', 'Declared before the loops so the panel can show it at every step.', 'Starts at 0; both loops below reuse it.', 'A let inside each for header would hide it between the loops.', 'Loop counters that are shown across several loops.'),
    N(4, 'Declares want, the parent the current node needs.', 'The climb below searches for exactly this id.', 'Set from the second number of each pair.', 'Reading nodes[i][1] inside the while condition would make the line harder to follow.', 'Naming the target of a search before the search starts.'),
    N(5, 'Declares walker, the node reached by the climb.', 'It moves from the previous node up towards the root.', 'Starts at 0 and is reset for every pair.', 'Recursion up the parents would need a helper function for the same walk.', 'A pointer that moves along parent links.'),
    N(6, 'Visits every pair once to fill the parent map.', 'The climb may ask about any node listed so far.', 'i runs from 0 to the last position.', 'Building the map lazily inside the main loop would miss nodes listed later, which cannot matter here but is harder to reason about.', 'A setup pass before the main check.'),
    N(7, 'Records this node\'s parent in the map.', 'Later climbs read it with parentOf.get.', 'set(id, parent); the root stores -1.', 'Storing -1 for the root gives the climb a natural stop value.', 'Turning a list of pairs into a lookup table.'),
    N(9, 'Checks that the first pair is the root.', 'A preorder walk always begins at the root, whatever the tree.', 'The root is the only pair whose parent is -1.', 'Checking inside the main loop would need a special case for i = 0 anyway.', 'Testing a required starting point before the main loop.'),
    N(10, 'Answers false: the order does not start at the root.', 'No preorder walk can begin anywhere else.', 'Returns immediately, nothing else is checked.', 'Continuing would only find more problems; one is enough.', 'Early exit on a broken precondition.'),
    N(12, 'Checks each pair after the first against the one before it.', 'Every step of a preorder walk is decided by where the walk just was.', 'i runs from 1 to the last position.', 'Starting at 0 would need a "previous" that does not exist.', 'Checking consecutive pairs of a sequence.'),
    N(13, 'Reads the parent the current node needs.', 'The climb succeeds only if it meets this parent.', 'The second number of the pair at position i.', 'Comparing whole pairs would mix up ids and parents.', 'Fixing the search target for this pass.'),
    N(14, 'Starts the climb at the previous node.', 'The new node must hang below the previous node or below one of its ancestors.', 'The first number of the pair at position i - 1.', 'Starting from the root would accept orders that jump back into a finished branch.', 'Looking backwards from the last visited item.'),
    N(15, 'Keeps climbing until the parent is found or the root is passed.', 'The parent must sit on the path from the previous node up to the root.', 'Stops at want (success) or at -1 (ran off the top).', 'Searching the whole tree for want would ignore the path rule.', 'Walking up an ancestor chain.'),
    N(16, 'Moves the walker one step up to its parent.', 'Each step tests the next ancestor.', 'One map lookup; the root\'s parent is -1, which ends the loop.', 'Storing a list of ancestors would save repeat work, which the stack approach does.', 'Following parent pointers.'),
    N(18, 'Checks whether the climb ran past the root.', 'If so, the needed parent is not an ancestor of the previous node.', 'walker is -1 only when the whole path was tried.', 'Testing walker !== want would mean the same thing here.', 'Reading the outcome of a search loop.'),
    N(19, 'Answers false: this node jumps into a branch the walk already left.', 'A preorder walk never returns to a finished subtree.', 'Returns immediately at the first bad pair.', 'Collecting every bad pair is possible but not asked for.', 'Early exit on the first counterexample.'),
    N(22, 'Answers true: every pair continued the walk correctly.', 'The order started at the root and each node hung below the path.', 'Reached only after all pairs passed.', 'Returning the count of good pairs would answer a different question.', 'The "all checks passed" result.'),
  ],
  complexity: { time: 'O(n · h)', space: 'O(n)', reason: 'Each of the n pairs may climb the whole path to the root, up to h steps (h is the height). The parent map holds n entries.' },
};

export const isArrayAPreorderOfSomeBinaryTree = problem<In, boolean>({
  id: 'is-array-a-preorder-of-some-binary-tree',
  title: 'Is Array a Preorder of Some Binary Tree',
  source: restCredit(840, 'Is Array a Preorder of Some Binary Tree', [
    tufPage('is-array-a-preorder-of-some-binary-tree', 'Is Array a Preorder of Some Binary Tree'),
    doocs(2764, 'Is Array a Preorder of Some Binary Tree'),
    leetcode('is-array-a-preorder-of-some-binary-tree', 2764, 'Is Array a Preorder of Some Binary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0840'],
  fields: [
    {
      name: 'nodes',
      label: 'Pairs "id parent", in order',
      hint: `Pairs separated by commas: 4 -1, 7 4, 2 7. Parent -1 marks the root. 1 to ${S(MAX_PAIRS)} pairs, ids 0 to ${S(MAX_ID)}, each node at most two children.`,
    },
  ],
  limits: `1–${S(MAX_PAIRS)} pairs, ids 0–${S(MAX_ID)}. (The original allows up to 100,000 pairs with ids up to 100,000; nine keep every climb and pop visible.)`,
  parse: (raw) => parseNodes(raw['nodes']),
  oracle({ nodes }) {
    let pos = 0;
    const parentAt = (k: number): number | undefined => nodes[k]?.[1];
    const visit = (id: number): void => {
      pos++;
      while (pos < nodes.length && parentAt(pos) === id) visit(nodes[pos]?.[0] ?? -1);
    };
    const first = nodes[0];
    if (first === undefined || first[1] !== -1) return false;
    visit(first[0]);
    return pos === nodes.length;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Keep the root path on a stack',
    idea: 'The ancestors of the node just visited form the path the walk can still back up along. Keep that path on a stack, root at the bottom. For each new pair, pop until the top is the node\'s parent: those popped nodes are finished for good. If the stack empties before the parent appears (and the node is not the root), the order is impossible. Otherwise push the node. Every node is pushed and popped at most once.',
    watch: ['i', 'id', 'parent', 'stack'],
    listing: `function solve({ nodes }) {
  const stack = [];
  let i = 0;
  let id = 0;
  let parent = 0;
  for (i = 0; i < nodes.length; i++) {
    id = nodes[i][0];
    parent = nodes[i][1];
    while (stack.length > 0 && stack[stack.length - 1] !== parent) {
      stack.pop();
    }
    if (stack.length === 0 && parent !== -1) {
      return false;
    }
    stack.push(id);
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Creates the stack holding the path from the root to the last visited node.', 'The next node may only attach somewhere on this path.', 'An array used with push and pop; the top is the last element.', 'A parent map plus a climb (the brute force) redoes this path every time.', 'Checking or building a tree from a depth-first order.'),
      N(3, 'Declares i, the position of the pair being read.', 'Declared before the loop so the panel shows it throughout.', 'The for loop below moves it from 0 upwards.', 'A let in the for header would hide it after the loop.', 'Loop counters that stay visible.'),
      N(4, 'Declares id, the node of the current pair.', 'It is pushed on the stack once its parent is confirmed.', 'Set from the first number of each pair.', 'Reading nodes[i][0] at the push would also work but is less readable.', 'Unpacking a pair into named parts.'),
      N(5, 'Declares parent, the parent of the current node.', 'The stack is popped until this id is on top.', 'Set from the second number of each pair; -1 for the root.', 'Keeping it in a variable keeps the while condition short.', 'Unpacking a pair into named parts.'),
      N(6, 'Reads the pairs in the given order, once each.', 'The order itself is what is being tested.', 'i runs from 0 to the last position.', 'Sorting or regrouping the pairs would destroy what is being checked.', 'A single left-to-right scan with a stack.'),
      N(7, 'Takes the node id from the pair.', 'This is the node the walk would visit now.', 'nodes[i][0], the first number of the pair.', 'Destructuring with const [id, parent] inside the loop hides them from the panel between passes.', 'Reading the current item of a scan.'),
      N(8, 'Takes the parent id from the pair.', 'The node must hang below this parent.', 'nodes[i][1], the second number; -1 means root.', 'Looking the parent up in a map is unnecessary: the pair carries it.', 'Reading the current item of a scan.'),
      N(9, 'Keeps popping while the top of the stack is not the parent.', 'Nodes above the parent are finished: preorder never returns to them.', 'Stops when the parent is on top or the stack is empty.', 'Searching the stack without popping would leave finished nodes in place and accept bad orders later.', 'Monotonic-stack style unwinding to a matching element.'),
      N(10, 'Removes a finished node from the path.', 'The walk has backed up past it and can never return.', 'pop drops the top element; each node is popped at most once.', 'Marking it finished in a set would need extra checks later.', 'Discarding stack entries that can no longer matter.'),
      N(12, 'Checks whether the parent was missing from the path.', 'An empty stack means the parent is not an ancestor of the last node; only the root may start an empty path.', 'Both parts must hold: an empty stack and a real parent (not -1).', 'Checking only stack.length === 0 would reject the root itself.', 'Detecting a failed search after unwinding.'),
      N(13, 'Answers false: this node cannot come next in any preorder walk.', 'Either it is not the first node with no parent, or it re-enters a finished branch.', 'Returns at the first impossible pair.', 'Reading on cannot repair the order.', 'Early exit on the first counterexample.'),
      N(15, 'Pushes the node: it is now the deepest point of the path.', 'Its own children, if any, must come right after it.', 'push adds it on top of its parent.', 'Pushing before the check would hide a failure.', 'Extending the current depth-first path.'),
      N(17, 'Answers true: every pair continued the walk correctly.', 'Each node was attached to a node on the current path.', 'Reached only after the whole scan succeeded.', 'Also checking that the stack is empty would be wrong: a valid walk can end deep in the tree.', 'The "all checks passed" result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each id is pushed once and popped at most once, so the while loop runs at most n times in total. The stack holds at most the height of the tree, up to n for a chain.' },
  },
  teaching: {
    statement: 'You are given the nodes of one binary tree as pairs [id, parent], where parent is -1 for the root. The pairs come in some order. Decide whether that order could be the preorder walk (node first, then its subtrees one after another) of the tree, with the children of each node taken in whichever order suits. Answer true or false.',
    inputFormat: 'nodes: pairs "id parent" separated by commas, e.g. 4 -1, 7 4, 2 7. Ids are different, exactly one parent is -1, every other parent is a listed id, and no node has more than two children.',
    outputFormat: 'true when the listed order is a possible preorder walk of the tree, false otherwise.',
    intuition: 'In preorder, after visiting a node the walk either goes down into a child or backs up to some ancestor and goes down a new branch there. So every new node must be a child of a node on the path from the root to the node just visited, and once the walk backs up past a node it never returns. That path behaves exactly like a stack.',
    bruteForce: 'For every pair, climb from the previous node up through the parents and check the new node\'s parent is met on the way: O(n · h).',
    optimal: 'Keep the current root path on a stack: pop until the parent is on top, fail if the stack empties, otherwise push the node. Every node is pushed and popped once: O(n).',
    edgeCases: [
      'A single pair (the root) → true.',
      'The first pair is not the root → false, because a preorder walk starts at the root.',
      'A chain where every node is the child of the one before → true.',
      'A node whose parent appeared earlier but in a branch the walk already left → false.',
      'Ids need not be 0..n-1 or sorted; only the parent links matter.',
    ],
    mistakes: [
      'Only checking that each parent appeared earlier in the list; that accepts orders that jump back into a finished branch.',
      'Requiring the stack to be empty at the end; a walk may finish deep inside the tree.',
      'Forgetting that the root must come first.',
      'Assuming the left child must come before the right one; the children may be visited in either order.',
    ],
    hints: [
      'After visiting a node, which nodes can the walk attach the next node to?',
      'Those nodes form the path from the root to the last node. What structure keeps a path you can only shorten from the bottom end?',
      'When you back up past a node, can it ever be the parent of a later node?',
    ],
    interview: 'Clarify that children may come in either order, that ids are unique, and that the pairs always form one valid tree. State the stack invariant (the stack is the root path of the last node) and that each node is pushed and popped at most once, giving O(n).',
  },
  examples: [
    { name: 'Valid, with a back-up', raw: { nodes: '5 -1, 8 5, 2 8, 6 5, 9 6' }, why: 'After 2 the walk backs up past 2 and 8 to reach 5 and goes down to 6 and 9: true.' },
    { name: 'Re-enters a finished branch', raw: { nodes: '5 -1, 8 5, 6 5, 2 8' }, why: 'Node 2 belongs under 8, but the walk already left 8 for 6: false.' },
    { name: 'Root not first', raw: { nodes: '3 1, 1 -1' }, why: 'The walk must start at the root 1, so the order fails at once: false.' },
    { name: 'Single root', raw: { nodes: '0 -1' }, why: 'The smallest input: one node is trivially its own preorder: true.' },
    { name: 'Chain', raw: { nodes: '4 -1, 7 4, 1 7' }, why: 'Each node is the child of the one just before, so no pops are needed: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_PAIRS);
    const pool = Array.from({ length: 21 }, (_, k) => k);
    for (let k = pool.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pool[k] ?? 0;
      pool[k] = pool[j] ?? 0;
      pool[j] = t;
    }
    const ids = pool.slice(0, n);
    const parent = new Map<number, number>();
    const kids = new Map<number, number[]>();
    for (let k = 0; k < n; k++) {
      const id = ids[k] ?? 0;
      kids.set(id, []);
      if (k === 0) {
        parent.set(id, -1);
        continue;
      }
      const open = ids.slice(0, k).filter((x) => (kids.get(x) ?? []).length < 2);
      const p = open[randInt(rand, 0, open.length - 1)] ?? (ids[0] ?? 0);
      parent.set(id, p);
      kids.get(p)?.push(id);
    }
    const order: number[] = [];
    const walk = (id: number): void => {
      order.push(id);
      const c = [...(kids.get(id) ?? [])];
      if (rand() < 0.5) c.reverse();
      for (const x of c) walk(x);
    };
    walk(ids[0] ?? 0);
    const r = rand();
    if (r < 0.35 && n > 1) {
      const a = randInt(rand, 0, n - 1);
      const b = randInt(rand, 0, n - 1);
      const t = order[a] ?? 0;
      order[a] = order[b] ?? 0;
      order[b] = t;
    } else if (r < 0.5) {
      for (let k = order.length - 1; k > 0; k--) {
        const j = randInt(rand, 0, k);
        const t = order[k] ?? 0;
        order[k] = order[j] ?? 0;
        order[j] = t;
      }
    }
    return { nodes: order.map((id) => `${S(id)} ${S(parent.get(id) ?? -1)}`).join(', ') };
  },
});
