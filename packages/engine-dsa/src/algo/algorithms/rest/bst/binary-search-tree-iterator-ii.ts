import { writeLevelTree, type TreeNode } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { parseTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, err, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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

type Op = 'next' | 'prev' | 'hasNext' | 'hasPrev';

interface In {
  readonly root: Node | null;
  readonly ops: Op[];
  readonly shape: ReadonlyArray<Shape>;
}

type Out = Array<number | boolean>;

const MAX_NODES = 9;
const MAX_OPS = 12;
const OPS: ReadonlyArray<Op> = ['next', 'prev', 'hasNext', 'hasPrev'];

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

/** The shape's values in inorder. */
function inorderOf(shape: ReadonlyArray<Shape>): number[] {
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
  return seq;
}

/** A random BST of distinct values 0..hi as level-order text; sometimes a sorted insertion order (a chain). */
function randomBst(rand: () => number, min: number, max: number, hi: number): string {
  const n = randInt(rand, min, max);
  const pool = Array.from({ length: hi + 1 }, (_, i) => i);
  const vals: number[] = [];
  for (let k = 0; k < n && pool.length > 0; k++) vals.push(pool.splice(randInt(rand, 0, pool.length - 1), 1)[0] ?? 0);
  if (rand() < 0.2) vals.sort((a, b) => a - b);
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

/** The tree; the node being handled is current, values already handed out are visited. */
function picture(v: Vars, input: In): Viz {
  const handed = nums(v['this.seen'] ?? v['this.vals']);
  const at = v['this.at'];
  const ids = handed.map((x) => input.shape.find((s) => s.value === x)?.id).filter((x): x is number => x !== undefined);
  const cur = v['cur.id'] ?? v['node.id'];
  const atId = typeof at === 'number' ? ids[at] : undefined;
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof cur === 'number' ? cur : atId ?? null,
    visited: ids,
    queue: [],
    output: [handed],
  };
}

const header = solveNote(
  'builds one BSTIterator over the tree, runs the operations in order and returns their answers',
  'root (the BST\'s top node) and ops (the list of operation names)',
  'solve stands in for the judge: it creates the iterator once and calls the methods the operations name.',
  'Design questions where an object answers a stream of calls and must remember its place.',
);

const driver = [
  N(2, 'Creates the iterator, it, over the tree.', 'Every later call must reach the same object, which remembers its place.', 'new runs the constructor once, before any operation.', 'Building a fresh iterator per call would forget the position.', 'The first step of any design problem: build the object.'),
  N(3, 'Starts the empty list out for the answers.', 'Each operation produces one answer: a value or true/false.', 'An array filled by push, one entry per operation.', 'Printing answers one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes each operation name in order, as op.', 'The calls must happen in the given order: the position depends on it.', 'for...of walks the ops list once.', 'An index loop works the same way, with more to read.', 'Replaying a script of calls on an object.'),
  N(5, 'Checks whether this operation is next.', 'Each name calls a different method.', 'Compares op with the string next.', 'A map from names to methods would avoid the chain of ifs.', 'Dispatching on a command name.'),
  N(6, 'Calls next and records the value it returns.', 'next moves one step forward and hands out that value.', 'The returned number is pushed onto out.', 'Recording the position instead of the value would not match the expected answers.', 'Consuming one item from an iterator.'),
  N(7, 'Checks whether this operation is prev.', 'prev moves one step back instead.', 'Reached only when op was not next.', 'Separate ifs would test every name each time.', 'Dispatching on a command name.'),
  N(8, 'Calls prev and records the value it returns.', 'prev steps back to the value handed out before.', 'The returned number is pushed onto out.', 'Recomputing the previous value from scratch would be slow.', 'Moving an iterator backwards.'),
  N(9, 'Checks whether this operation is hasNext.', 'hasNext only asks, it does not move.', 'Reached only when op was neither next nor prev.', 'The last case needs no test, so hasPrev falls to the else.', 'Dispatching on a command name.'),
  N(10, 'Calls hasNext and records true or false.', 'It tells whether a larger value is still to come.', 'The returned boolean is pushed onto out.', 'Calling next and catching a failure would move the iterator.', 'Querying an iterator without moving it.'),
  N(12, 'Calls hasPrev and records true or false.', 'It tells whether a smaller value was handed out before.', 'The only name left, so no test is needed.', 'Validating the name here was already done by the input parser.', 'Querying an iterator without moving it.'),
  N(15, 'Returns the answers, one per operation.', 'They are compared with the expected answers in order.', 'out holds numbers and booleans in call order.', 'Returning only the last answer would lose the sequence.', 'The end of replaying a script of calls.'),
  N(17, 'Declares the BSTIterator class.', 'The problem asks for an object with four methods that share a position.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure returning four functions would be an equivalent design.', 'Design questions that wrap state behind methods.'),
];

const tail = (at: number) => [
  N(at, 'Declares hasPrev, which says whether a step back is possible.', 'prev is only allowed when an earlier value exists.', 'Reads the position only.', 'Keeping a separate flag would duplicate the position.', 'A query method on an iterator.'),
  N(at + 1, 'Answers true when the position is past the first value.', 'At position 0 (or before any next) there is nothing smaller handed out.', 'A single comparison of this.at with 0.', 'Comparing with -1 would allow stepping back to before the start.', 'Bounds check on a cursor.'),
  N(at + 3, 'Declares prev, which steps back one value.', 'Going back revisits a value already handed out.', 'Moves the position, then reads the stored value.', 'Re-walking the tree to find the predecessor would be slow.', 'Moving a cursor backwards.'),
  N(at + 4, 'Moves the position one step back.', 'The previous value is the one just before this position.', 'this.at shrinks by one.', 'Keeping two cursors would add state without need.', 'Moving a cursor backwards.'),
  N(at + 5, 'Returns the value at the new position.', 'That value was handed out earlier and is stored.', 'An array read by index.', 'Searching the tree again would cost O(h).', 'Reading a remembered value.'),
];

const bruteApproach = {
  name: 'Flatten the whole tree up front',
  idea: 'The constructor walks the whole tree inorder and stores every value in a sorted list; the iterator is then just a position in that list. Every call is O(1), but the first call already paid for all n values and the list always takes O(n) memory, even if only a few values are ever asked for.',
  watch: ['op', 'out', 'this.at', 'this.vals', 'node.id', 'node.val'],
  listing: `function solve({ root, ops }) {
  const it = new BSTIterator(root);
  const out = [];
  for (const op of ops) {
    if (op === 'next') {
      out.push(it.next());
    } else if (op === 'prev') {
      out.push(it.prev());
    } else if (op === 'hasNext') {
      out.push(it.hasNext());
    } else {
      out.push(it.hasPrev());
    }
  }
  return out;
}
class BSTIterator {
  constructor(root) {
    this.vals = [];
    this.at = -1;
    this.fill(root);
  }
  fill(node) {
    if (node === null) {
      return;
    }
    this.fill(node.left);
    this.vals.push(node.val);
    this.fill(node.right);
  }
  hasNext() {
    return this.at < this.vals.length - 1;
  }
  next() {
    this.at++;
    return this.vals[this.at];
  }
  hasPrev() {
    return this.at > 0;
  }
  prev() {
    this.at--;
    return this.vals[this.at];
  }
}`,
  notes: [
    header,
    ...driver,
    N(18, 'Runs once when the iterator is created, with the root.', 'All the work of this version happens here.', 'It sets up the list and the position, then fills the list.', 'Doing the work lazily in next is what the optimal version does.', 'Preparing an object\'s state at construction time.'),
    N(19, 'Starts this.vals, the sorted list of all values.', 'The iterator will move over this list.', 'An empty array filled by fill.', 'Keeping only the root and walking on demand saves memory.', 'Precomputing an answer list.'),
    N(20, 'Starts the position at -1, before the first value.', 'The first next must land on index 0.', 'One less than the first index.', 'Starting at 0 would need a separate "started" flag.', 'A cursor placed before the first item.'),
    N(21, 'Fills the list from the whole tree.', 'Every value must be in the list before any call.', 'One call to fill from the root.', 'Filling inside next would spread the cost out.', 'Eager preparation of data.'),
    N(23, 'Declares fill, which appends the values under node in increasing order.', 'An inorder walk of a BST is sorted, which is the iteration order.', 'Recurse left, record, recurse right.', 'Collecting in any order and sorting costs O(n log n).', 'Reading a BST in sorted order.'),
    N(24, 'Checks for a missing node.', 'An empty spot has no value to add.', 'A strict comparison with null.', 'Checking children before each call would repeat the test.', 'The base case of a tree recursion.'),
    N(25, 'Ends this call for a missing node.', 'There is nothing below an empty spot.', 'A bare return with no value.', 'Returning a list from each call would need joining lists.', 'Ending a recursive branch.'),
    N(27, 'Fills the left subtree first.', 'All of its values are smaller than node.', 'A recursive call on node.left.', 'Visiting the node first would break the sorted order.', 'Inorder traversal.'),
    N(28, 'Adds this node\'s value after everything smaller.', 'This keeps the list sorted.', 'push appends to this.vals.', 'Inserting into a sorted position would cost more.', 'Inorder traversal.'),
    N(29, 'Fills the right subtree last.', 'All of its values are larger than node.', 'A recursive call on node.right.', 'An explicit stack would avoid recursion.', 'Inorder traversal.'),
    N(31, 'Declares hasNext, which says whether a larger value is left.', 'next is only allowed when one exists.', 'Reads the position and the list length.', 'A counter of remaining values would duplicate this.', 'A query method on an iterator.'),
    N(32, 'Answers true while the position is before the last index.', 'Then at least one value is still ahead.', 'Compares this.at with the last index.', 'Using <= would allow stepping past the end.', 'Bounds check on a cursor.'),
    N(34, 'Declares next, which steps forward one value.', 'Each next hands out the next larger value.', 'Moves the position, then reads the list.', 'Walking the tree on each call is the lazy design.', 'Moving a cursor forward.'),
    N(35, 'Moves the position one step forward.', 'The next value sits right after the current one.', 'this.at grows by one.', 'Reading before moving would return the old value.', 'Moving a cursor forward.'),
    N(36, 'Returns the value at the new position.', 'The list was filled in sorted order, so it is the next larger value.', 'An array read by index.', 'Removing values from the list would make prev impossible.', 'Reading a precomputed value.'),
    ...tail(38),
  ],
  complexity: { time: 'O(n + q)', space: 'O(n)', reason: 'The constructor walks all n nodes once; each of the q calls is a constant-time index move. The list always holds all n values.' },
};

export const binarySearchTreeIteratorII = problem<In, Out>({
  id: 'binary-search-tree-iterator-ii',
  title: 'Binary Search Tree Iterator II',
  source: restCredit(747, 'Binary Search Tree Iterator II', [
    tufPage('binary-search-tree-iterator-ii', 'Binary Search Tree Iterator II'),
    doocs(1586, 'Binary Search Tree Iterator II'),
    leetcode('binary-search-tree-iterator-ii', 1586, 'Binary Search Tree Iterator II'),
  ]),
  family: 'tree',
  catalogueIds: ['t0747'],
  fields: [
    { name: 'tree', label: 'BST, level by level', hint: `Values row by row, null for a missing child: 40, 20, 60. A BST with distinct values 0 to 99, 1 to ${S(MAX_NODES)} nodes.` },
    { name: 'ops', label: 'Operations', hint: `next, prev, hasNext or hasPrev, separated by commas; 1 to ${S(MAX_OPS)} of them. next needs a value ahead, prev a value behind.` },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 0 to 99 forming a BST; 1–${S(MAX_OPS)} operations, each call valid at its moment. (The original allows 10^5 nodes and 10^5 calls; small sizes keep every move visible.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 1, max: MAX_NODES });
    if (!t.ok) return t;
    const off = t.input.find((v) => v !== null && v < 0);
    if (off !== undefined && off !== null) return err('tree', `${S(off)} is below 0; every value must be 0 to 99.`);
    const { root, shape } = build(t.input);
    const sorted = inorderOf(shape);
    if (!sorted.every((x, i) => i === 0 || (sorted[i - 1] ?? x) < x)) return err('tree', 'This tree is not a BST with distinct values: an inorder walk must give strictly increasing values.');
    const words = (raw['ops'] ?? '').split(/[\s,]+/).filter((w) => w.length > 0);
    if (words.length === 0) return err('ops', 'Enter at least one operation: next, prev, hasNext or hasPrev.');
    if (words.length > MAX_OPS) return err('ops', `${S(words.length)} operations is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    let at = -1;
    for (const [k, w] of words.entries()) {
      const op = OPS.find((o) => o.toLowerCase() === w.toLowerCase());
      if (op === undefined) return err('ops', `"${w}" is not an operation; use next, prev, hasNext or hasPrev.`);
      if (op === 'next') {
        if (at >= sorted.length - 1) return err('ops', `Operation ${S(k + 1)} (next) has no larger value left to hand out.`);
        at++;
      }
      if (op === 'prev') {
        if (at <= 0) return err('ops', `Operation ${S(k + 1)} (prev) has no smaller value handed out before it.`);
        at--;
      }
      ops.push(op);
    }
    return { ok: true, input: { root, ops, shape } };
  },
  oracle({ shape, ops }) {
    const sorted = shape.map((s) => s.value).sort((a, b) => a - b);
    let p = -1;
    return ops.map((op): number | boolean => {
      if (op === 'hasNext') return p + 1 < sorted.length;
      if (op === 'hasPrev') return p >= 1;
      p += op === 'next' ? 1 : -1;
      return sorted[p] ?? -1;
    });
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Lazy stack walk plus a list of values already seen',
    idea: 'Keep the usual inorder stack (the path of left children still waiting) and a list of the values handed out so far, with a position in it. next first reuses the list if prev stepped back; only when the position runs past the list does it pop the stack, record the new value and push the left path of its right subtree. prev is just a step back in the list. Starting costs O(h), and each node is pushed and popped once over all calls.',
    watch: ['op', 'out', 'this.at', 'this.seen', 'this.stack.length', 'cur.id', 'cur.val', 'node.id', 'node.val'],
    listing: `function solve({ root, ops }) {
  const it = new BSTIterator(root);
  const out = [];
  for (const op of ops) {
    if (op === 'next') {
      out.push(it.next());
    } else if (op === 'prev') {
      out.push(it.prev());
    } else if (op === 'hasNext') {
      out.push(it.hasNext());
    } else {
      out.push(it.hasPrev());
    }
  }
  return out;
}
class BSTIterator {
  constructor(root) {
    this.seen = [];
    this.at = -1;
    this.stack = [];
    this.pushLeft(root);
  }
  pushLeft(node) {
    let cur = node;
    while (cur !== null) {
      this.stack.push(cur);
      cur = cur.left;
    }
  }
  hasNext() {
    return this.at < this.seen.length - 1 || this.stack.length > 0;
  }
  next() {
    this.at++;
    if (this.at === this.seen.length) {
      const node = this.stack.pop();
      this.seen.push(node.val);
      this.pushLeft(node.right);
    }
    return this.seen[this.at];
  }
  hasPrev() {
    return this.at > 0;
  }
  prev() {
    this.at--;
    return this.seen[this.at];
  }
}`,
    notes: [
      header,
      ...driver,
      N(18, 'Runs once when the iterator is created, with the root.', 'Only the left path is prepared; the rest waits until it is asked for.', 'Sets up the seen list, the position and the stack.', 'Flattening the whole tree here is the brute-force design.', 'Preparing an object\'s state lazily.'),
      N(19, 'Starts this.seen, the values handed out so far, in order.', 'prev needs to go back to values already handed out.', 'An empty array that next extends one value at a time.', 'Re-finding predecessors in the tree would cost O(h) per prev.', 'Remembering a history to allow stepping back.'),
      N(20, 'Starts the position at -1, before the first value.', 'The first next must land on index 0.', 'One less than the first index of seen.', 'Starting at 0 would need a separate "started" flag.', 'A cursor placed before the first item.'),
      N(21, 'Starts the stack of nodes still waiting to be handed out.', 'The top of the stack is always the next new value.', 'An empty array used with push and pop.', 'Parent pointers would also allow a walk, but these nodes have none.', 'Iterative inorder traversal.'),
      N(22, 'Pushes the root and its chain of left children.', 'The smallest value is at the end of that chain.', 'One call to pushLeft from the root.', 'Pushing the whole tree would bring back O(n) memory.', 'Starting an iterative inorder walk.'),
      N(24, 'Declares pushLeft, which stacks node and every left child under it.', 'Those nodes come out in increasing order as the stack is popped.', 'A loop that follows left links to the bottom.', 'A recursive version works too, but a loop keeps the stack explicit.', 'The core move of an iterative inorder walk.'),
      N(25, 'Starts cur at the given node.', 'The loop walks down from here.', 'A local copy, so the parameter is left alone.', 'Reusing node directly would also work.', 'Walking a chain of links.'),
      N(26, 'Keeps going while there is a node to stack.', 'The chain ends at a missing left child.', 'Checks cur against null on every pass.', 'A recursive call would stop on the same condition.', 'Walking down a chain of left links.'),
      N(27, 'Pushes cur onto the stack.', 'It must come out after everything in its left subtree.', 'push onto this.stack.', 'A queue would hand values out in the wrong order.', 'Iterative inorder traversal.'),
      N(28, 'Moves cur to its left child.', 'Smaller values are further left.', 'Follows the left link.', 'Following right links would give the largest first.', 'Walking down a chain of left links.'),
      N(31, 'Declares hasNext, which says whether a larger value is left.', 'next is only allowed when one exists.', 'Checks the seen list first, then the stack.', 'Counting the nodes in advance would need a full walk.', 'A query method on an iterator.'),
      N(32, 'Answers true when a seen value lies ahead or the stack still holds nodes.', 'After prev, values ahead are already in seen; new ones come from the stack.', 'Two tests joined by ||.', 'Checking only the stack would say false after stepping back from the end.', 'Bounds check on a lazy cursor.'),
      N(34, 'Declares next, which steps forward one value.', 'It either replays a seen value or produces a new one.', 'Moves the position, then fills seen only if needed.', 'Always popping the stack would lose the values replayed after prev.', 'Moving a lazy cursor forward.'),
      N(35, 'Moves the position one step forward.', 'The answer is the value at the new position.', 'this.at grows by one.', 'Reading before moving would return the old value.', 'Moving a cursor forward.'),
      N(36, 'Checks whether the position has run past the seen values.', 'Only then must a new value be produced from the stack.', 'Compares the position with the length of seen.', 'Testing the stack instead would ignore values replayed after prev.', 'Deciding between cached and fresh work.'),
      N(37, 'Pops the next node in sorted order, into node.', 'The top of the stack is the smallest value not yet handed out.', 'pop removes the last element pushed.', 'shift would take the oldest entry, which is the wrong order.', 'Iterative inorder traversal.'),
      N(38, 'Records the new value in seen.', 'prev may need it later, and the return reads it from there.', 'push appends to this.seen at index this.at.', 'Returning it without storing would break stepping back.', 'Caching computed results.'),
      N(39, 'Stacks the left path of the popped node\'s right subtree.', 'The next larger values live there, smallest at the end of that path.', 'One call to pushLeft with node.right (null pushes nothing).', 'Pushing the whole right subtree would spend memory early.', 'Iterative inorder traversal.'),
      N(41, 'Returns the value at the new position.', 'It is either a replayed value or the one just produced.', 'An array read by index.', 'Returning node.val would be wrong when a value was replayed.', 'Reading a cached value.'),
      ...tail(43),
    ],
    complexity: { time: 'O(h + q)', space: 'O(h + k)', reason: 'The constructor pushes one left path, O(h). Over all q calls each node is pushed and popped at most once, so calls are O(1) amortised. The stack holds up to h nodes and seen holds the k values handed out.' },
  },
  teaching: {
    statement: 'Design an iterator over a binary search tree that hands out its values in increasing order and can also step back. It starts before the smallest value. next moves one step forward and returns that value; prev moves one step back and returns that value; hasNext says whether a step forward is possible; hasPrev says whether a step back is possible. Run the given operations in order and return what each one returns.',
    inputFormat: 'tree: the BST level by level, null for a missing child, distinct values 0 to 99, at least one node. ops: next, prev, hasNext and hasPrev separated by commas; every next and prev is allowed at its moment.',
    outputFormat: 'A list in square brackets with one answer per operation: a number for next and prev, true or false for hasNext and hasPrev.',
    intuition: 'Going forward is the classic stack-based inorder walk: the stack holds the path of left children still waiting. Going backward needs memory of where you have been, so keep every value handed out in a list with a position in it. next reuses the list when it can and only asks the stack for a truly new value.',
    bruteForce: 'Flatten the whole tree inorder into a list in the constructor, then move a position over it: O(n) to start, O(1) per call, O(n) memory.',
    optimal: 'Lazy stack walk plus a seen list: O(h) to start, O(1) amortised per call, memory O(h) for the stack plus one entry per value actually handed out.',
    edgeCases: [
      'A single node, with value 0: hasPrev is false and hasNext is true before the first next.',
      'Right after the first next, hasPrev is still false: there is nothing smaller to step back to.',
      'next after prev must replay a stored value, not pop the stack.',
      'A one-sided chain puts every node on the stack at once (left chain) or one at a time (right chain).',
    ],
    mistakes: [
      'Popping the stack on every next, even after prev stepped back.',
      'Making hasNext look only at the stack, which says false while stored values still lie ahead.',
      'Letting hasPrev be true at the first value (testing at >= 0 instead of at > 0).',
      'Starting the position at 0, so the first next skips the smallest value.',
    ],
    hints: [
      'How does the ordinary BST iterator produce the next value with a stack?',
      'To go back, what must you remember about the values already handed out?',
    ],
    interview: 'Start from the eager version (flatten + index), then improve memory and start-up time with the lazy stack. The key design point is the seen list with a position: next must replay from it after prev. State the amortised O(1) bound and the O(h + k) memory.',
  },
  examples: [
    {
      name: 'Forward, back, forward again',
      raw: { tree: '40, 20, 60, 10, 30, 50, 70', ops: 'next, next, next, prev, hasPrev, prev, hasPrev, next, next, next, hasNext' },
      why: 'Steps back twice to 10, then forward: 20 and 30 are replayed from the seen list and only 40 is new.',
    },
    { name: 'Single node with value 0', raw: { tree: '0', ops: 'hasPrev, hasNext, next, hasNext, hasPrev' }, why: 'The smallest tree: one value, and no step back is ever possible.' },
    { name: 'Right-leaning chain', raw: { tree: '5, null, 8, null, 9', ops: 'next, next, prev, next, next, hasNext' }, why: 'A skewed tree: each new value comes from a one-node left path; ends with nothing left.' },
  ],
  generate(rand) {
    const hi = rand() < 0.3 ? 9 : 99;
    const tree = randomBst(rand, 1, MAX_NODES, hi);
    const n = tree.split(', ').filter((x) => x !== 'null').length;
    const count = randInt(rand, 1, MAX_OPS);
    const ops: Op[] = [];
    let at = -1;
    for (let k = 0; k < count; k++) {
      const allowed = OPS.filter((o) => (o === 'next' ? at < n - 1 : o === 'prev' ? at > 0 : true));
      const op = allowed[randInt(rand, 0, allowed.length - 1)] ?? 'hasNext';
      if (op === 'next') at++;
      if (op === 'prev') at--;
      ops.push(op);
    }
    return { tree, ops: ops.join(', ') };
  },
});
