import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** An n-ary tree node as the listings see it: a value and an ordered list of children. */
interface NNode {
  val: number;
  children: NNode[];
}

interface In {
  readonly root: NNode | null;
}

interface Out {
  readonly serial: Array<number | null>;
  readonly deepCopy: boolean;
}

const MAX_NODES = 10;
const MAX_VAL = 99;

const header = solveNote(
  'returns a deep copy of an n-ary tree, written out level by level (null closes each node\'s list of children), plus deepCopy: whether no node of the copy is a node of the original',
  'root (the tree\'s top node, or null for an empty tree)',
  'A plain function. The copy is returned as plain data so it can be compared and printed; the deepCopy flag is the proof that new nodes were made.',
  'Copying a nested structure (a document outline, a folder tree, a menu) so the copy can be edited without touching the original.',
);

/** Reads "1, null, 3, 2, 4, null, 5, 6": root, null, then each node's children in level order, each list closed by null. */
function readTree(raw: string | undefined): Parsed<In> {
  const text = (raw ?? '').trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (text === '') return err('tree', 'Enter the tree level by level, e.g. "1, null, 3, 2, null, 5". Write null for an empty tree.');
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  for (const p of parts) if (p !== 'null' && !/^-?\d+$/.test(p)) return err('tree', `"${p}" is neither a whole number nor null.`);
  if (parts[0] === 'null') {
    if (parts.length > 1) return err('tree', 'The root is null (an empty tree), so nothing may follow it.');
    return { ok: true, input: { root: null } };
  }
  if (parts.length > 1 && parts[1] !== 'null') return err('tree', 'The root must be followed by null: the root sits alone on its level.');
  const seen = new Set<number>();
  const make = (p: string): NNode | string => {
    const v = Number(p);
    if (v < 1 || v > MAX_VAL) return `${p} is outside 1 to ${S(MAX_VAL)}.`;
    if (seen.has(v)) return `${p} appears twice; in this playground values are distinct so the picture can name each node.`;
    seen.add(v);
    return { val: v, children: [] };
  };
  const root = make(parts[0] as string);
  if (typeof root === 'string') return err('tree', root);
  const queue: NNode[] = [root];
  let head = 0;
  let k = 2;
  while (k < parts.length) {
    const parent = queue[head];
    if (parent === undefined) return err('tree', `Value ${S(k + 1)} ("${parts[k] ?? ''}") has no parent: every node before it already closed its list of children.`);
    head += 1;
    while (k < parts.length && parts[k] !== 'null') {
      const child = make(parts[k] as string);
      if (typeof child === 'string') return err('tree', child);
      parent.children.push(child);
      queue.push(child);
      k += 1;
    }
    k += 1;
  }
  if (seen.size > MAX_NODES) return err('tree', `${S(seen.size)} nodes is over the limit of ${S(MAX_NODES)}.`);
  return { ok: true, input: { root } };
}

function writeTree(root: NNode | null): string {
  if (root === null) return 'null';
  const out: Array<number | null> = [root.val, null];
  const queue = [root];
  for (let h = 0; h < queue.length; h++) {
    for (const c of (queue[h] as NNode).children) {
      out.push(c.val);
      queue.push(c);
    }
    out.push(null);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out.map((x) => (x === null ? 'null' : S(x))).join(', ');
}

type OutKey = 'serial' | 'shared' | 'ifFresh' | 'rootVal' | 'rootNull' | 'again' | 'loop' | 'take' | 'step' | 'check' | 'kids' | 'pushKid' | 'queueKid' | 'close' | 'trim' | 'pop' | 'ret';

/** Notes for the part both listings share: writing the copy out level by level and checking it shares no node. */
function outNotes(at: Readonly<Record<OutKey, number>>): ReturnType<typeof N>[] {
  return [
    N(at.serial, 'Starts the list the copy will be written into.', 'The answer is returned as plain values, so the copy must be written out.', 'An empty array that collects values and nulls.', 'Returning the copy\'s root node would not print or compare as plainly.', 'Serialising a tree for output.'),
    N(at.shared, 'Starts the "shares a node with the original" flag at false.', 'A deep copy must not reuse any original node; this flag proves it.', 'It turns true only if a copy node is found among the originals.', 'Comparing values cannot tell a copy from the original; identity can.', 'Checking object identity, not equality.'),
    N(at.ifFresh, 'Checks whether there is a copy to write out.', 'An empty tree has no root, and its written form is an empty list.', 'fresh is null only when the original was empty.', 'Letting the loop below handle null would crash on fresh.val.', 'Guarding the empty-tree case.'),
    N(at.rootVal, 'Writes the copy\'s root value first.', 'The level-order form starts with the root alone.', 'push adds fresh.val to the list.', 'Writing it inside the loop would need a special case anyway.', 'The first entry of a level-order list.'),
    N(at.rootNull, 'Writes null after the root.', 'In this format null closes a list of children; the root sits alone on its level.', 'push adds null as the end marker of the group.', 'Leaving it out would make the root\'s children look like its siblings.', 'The separator rule of the n-ary level-order format.'),
    N(at.again, 'Starts a queue with the copy\'s root.', 'Nodes must be written in level order: a queue gives that.', 'A one-element array read with a head pointer.', 'A recursive walk would write depth-first, the wrong format.', 'Breadth-first traversal.'),
    N(at.loop, 'Keeps going while copy nodes are waiting.', 'Every node must write out its children.', 'head < again.length means nodes are left.', 'shift() would shrink the queue but costs more per step.', 'The main loop of a breadth-first walk.'),
    N(at.take, 'Takes the next copy node from the queue.', 'Its children are written next, keeping level order.', 'cur = again[head], read by position.', 'again.shift() gives the same node.', 'Dequeuing in a breadth-first walk.'),
    N(at.step, 'Moves the queue head past this node.', 'It has been taken and must not be read again.', 'head grows by one, to the next waiting node.', 'Forgetting this would loop forever on the same node.', 'Advancing a queue head.'),
    N(at.check, 'Notes whether this copy node is one of the original nodes.', 'This is the proof of a deep copy: no node object may be shared.', 'originals.has tests object identity; once true, shared stays true.', 'An if with an assignment inside does the same in two lines.', 'Verifying that a clone is independent.'),
    N(at.kids, 'Visits each child of the current copy node, in order.', 'Children are written in their original order.', 'for...of over cur.children.', 'An index loop works the same.', 'Expanding a node of an n-ary tree.'),
    N(at.pushKid, 'Writes the child\'s value.', 'Its value is part of the copy\'s level-order form.', 'push adds kid.val to the list.', 'Writing the node object would make the answer hard to print.', 'Recording values during traversal.'),
    N(at.queueKid, 'Queues the child so its own children are written later.', 'Level order writes a node\'s children only after all earlier nodes\' children.', 'push adds kid to the back of the queue.', 'Recursing here would break level order.', 'Enqueuing in a breadth-first walk.'),
    N(at.close, 'Writes null to close this node\'s children.', 'Without it a reader could not tell where one node\'s children end.', 'push adds null, even for a leaf with no children.', 'Writing a child count instead is another valid format, but not this one.', 'The separator rule of the n-ary level-order format.'),
    N(at.trim, 'Checks for a null at the end of the list.', 'The closing nulls of the last leaves carry no information.', 'Looks at the last entry while the list is not empty.', 'Keeping them is harmless but makes the answer longer than the input.', 'Normalising a serialised tree.'),
    N(at.pop, 'Removes one trailing null.', 'The canonical form ends with the last real value.', 'pop() drops the last entry.', 'Slicing once at the last value does the same in one step.', 'Trimming trailing separators.'),
    N(at.ret, 'Returns the written copy and the deep-copy flag.', 'The values show the copy has the same shape; the flag shows it shares no node.', 'deepCopy is true when no copy node was an original node.', 'Returning only the values could not tell a deep copy from returning root itself.', 'Returning a plain-data summary of a structure.'),
  ];
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const vals: number[] = [];
  const edges: Array<{ u: number; v: number; w: number }> = [];
  if (input.root !== null) {
    const queue: NNode[] = [input.root];
    vals.push(input.root.val);
    for (let h = 0; h < queue.length; h++) {
      const nd = queue[h] as NNode;
      for (const c of nd.children) {
        edges.push({ u: h, v: vals.length, w: 1 });
        vals.push(c.val);
        queue.push(c);
      }
    }
  }
  const at = (x: unknown): number | null => (typeof x === 'number' && vals.includes(x) ? vals.indexOf(x) : null);
  const written = Array.isArray(v['serial']) && (v['serial'] as unknown[]).length > 0 ? (v['serial'] as unknown[]) : Array.isArray(v['list']) ? (v['list'] as unknown[]) : [];
  const settled = written.flatMap((x) => {
    const k = at(x);
    return k === null ? [] : [k];
  });
  const facts = [`written: [${written.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`];
  if (typeof v['made'] === 'number') facts.push(`copies made = ${S(v['made'])}`);
  if (typeof v['shared'] === 'boolean') facts.push(`a copy node is an original node = ${v['shared'] ? 'yes' : 'no'}`);
  return {
    kind: 'graph',
    n: vals.length,
    edges,
    directed: true,
    current: at(v['node.val']) ?? at(v['kid.val']) ?? at(v['cur.val']),
    settled,
    frontier: facts,
    frontierLabel: 'node numbers are level-order positions; the number on each node is its value',
    dist: vals,
    edge: null,
    treeEdges: edges.filter((e) => settled.includes(e.v)).map((e) => [e.u, e.v] as const),
  };
}

export const cloneNAryTree = problem<In, Out>({
  id: 'clone-n-ary-tree',
  title: 'Clone N-ary Tree',
  source: restCredit(652, 'Clone N-ary Tree', [
    tufPage('clone-n-ary-tree', 'Clone N-ary Tree'),
    doocs(1490, 'Clone N-ary Tree'),
    leetcode('clone-n-ary-tree', 1490, 'Clone N-ary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0652'],
  fields: [
    { name: 'tree', label: 'Tree (level order)', hint: `Root, null, then each node's children in level order, each list closed by null: "1, null, 3, 2, null, 5". Values 1 to ${S(MAX_VAL)}, distinct, up to ${S(MAX_NODES)} nodes. "null" alone is the empty tree.` },
  ],
  limits: `0–${S(MAX_NODES)} nodes, distinct values 1–${S(MAX_VAL)}. (The original allows 10,000 nodes and depth up to 1,000; distinct values here only let the picture name each node.)`,
  parse: (raw) => readTree(raw['tree']),
  oracle({ root }) {
    if (root === null) return { serial: [], deepCopy: true };
    const copy = JSON.parse(JSON.stringify(root)) as NNode;
    const originals: NNode[] = [];
    const gather = (nd: NNode): void => {
      originals.push(nd);
      nd.children.forEach(gather);
    };
    gather(root);
    let fresh = true;
    const check = (nd: NNode): void => {
      if (originals.includes(nd)) fresh = false;
      nd.children.forEach(check);
    };
    check(copy);
    const serial: Array<number | null> = [copy.val, null];
    let level: NNode[] = [copy];
    while (level.length > 0) {
      const next: NNode[] = [];
      for (const nd of level) {
        for (const c of nd.children) {
          serial.push(c.val);
          next.push(c);
        }
        serial.push(null);
      }
      level = next;
    }
    while (serial.length > 0 && serial[serial.length - 1] === null) serial.pop();
    return { serial, deepCopy: fresh };
  },
  format: (o) => `[${o.serial.map((x) => (x === null ? 'null' : S(x))).join(', ')}] · deep copy: ${o.deepCopy ? 'yes' : 'no'}`,
  pic,
  brute: {
    name: 'Write it down, then rebuild from the list',
    idea: 'Serialise the original tree into its level-order list (values, with null closing each node\'s children), then build brand-new nodes from that list alone, the way a parser would. The copy can share nothing with the original because it was made from numbers, not nodes. It costs an extra list and an extra pass.',
    watch: ['list', 'head', 'cur.val', 'kid.val', 'k', 'made', 'serial', 'shared'],
    listing: `function solve({ root }) {
  const originals = new Set();
  const list = [];
  let cur = null;
  let kid = null;
  let head = 0;
  if (root !== null) {
    list.push(root.val);
    list.push(null);
    const queue = [root];
    while (head < queue.length) {
      cur = queue[head];
      head++;
      originals.add(cur);
      for (kid of cur.children) {
        list.push(kid.val);
        queue.push(kid);
      }
      list.push(null);
    }
  }
  let fresh = null;
  let k = 2;
  let made = 0;
  if (list.length > 0) {
    fresh = { val: list[0], children: [] };
    made++;
    const built = [fresh];
    head = 0;
    while (k < list.length) {
      cur = built[head];
      head++;
      while (k < list.length && list[k] !== null) {
        kid = { val: list[k], children: [] };
        cur.children.push(kid);
        built.push(kid);
        made++;
        k++;
      }
      k++;
    }
  }
  const serial = [];
  let shared = false;
  if (fresh !== null) {
    serial.push(fresh.val);
    serial.push(null);
    const again = [fresh];
    head = 0;
    while (head < again.length) {
      cur = again[head];
      head++;
      shared = shared || originals.has(cur);
      for (kid of cur.children) {
        serial.push(kid.val);
        again.push(kid);
      }
      serial.push(null);
    }
  }
  while (serial.length > 0 && serial[serial.length - 1] === null) {
    serial.pop();
  }
  return { serial, deepCopy: !shared };
}`,
    notes: [
      header,
      N(2, 'Starts an empty set of the original nodes.', 'Later the copy is checked against it to prove no node was reused.', 'A Set compares objects by identity.', 'An array with includes works but is slower to search.', 'Remembering objects by identity.'),
      N(3, 'Starts the list the original is written into.', 'The copy will be rebuilt from these numbers alone.', 'An empty array of values and nulls.', 'Writing a string would need parsing back into numbers.', 'Serialising before deserialising.'),
      N(4, 'Declares cur, the node being worked on.', 'Declared once so the trace can show it in every step.', 'Reused by all three passes.', 'A fresh const per loop would hide it between passes.', 'Loop variables declared up front.'),
      N(5, 'Declares kid, a child of cur.', 'Same reason: visible to the trace throughout.', 'Reused by every child loop.', 'A const in the loop header would vanish between loops.', 'Loop variables declared up front.'),
      N(6, 'Declares head, the queue\'s read position.', 'All three passes read a queue by position.', 'It starts at 0 and is reset before each later pass.', 'Using shift() would need no head but costs more.', 'An array used as a queue.'),
      N(7, 'Checks that the original tree is not empty.', 'An empty tree writes nothing at all.', 'root is null only for the empty tree.', 'Reading root.val on null would crash.', 'Guarding the empty-tree case.'),
      N(8, 'Writes the root\'s value first.', 'The level-order form starts with the root.', 'push adds root.val.', 'Writing it inside the loop would need a special case.', 'The first entry of a level-order list.'),
      N(9, 'Writes null after the root.', 'The root sits alone on its level; null closes that group.', 'push adds null as the end marker of the group.', 'Leaving it out would merge the root with its children.', 'The separator rule of the n-ary format.'),
      N(10, 'Starts a queue with the original root.', 'Writing in level order needs a queue.', 'A one-element array read by position.', 'Recursion would write depth-first, the wrong order.', 'Breadth-first traversal.'),
      N(11, 'Keeps going while original nodes are waiting.', 'Every node must write its list of children.', 'head < queue.length means nodes are left.', 'Checking queue.length > 0 would need shift().', 'The main loop of a breadth-first walk.'),
      N(12, 'Takes the next original node.', 'Its children come next in level order.', 'cur = queue[head].', 'queue.shift() gives the same node.', 'Dequeuing in a breadth-first walk.'),
      N(13, 'Moves the queue head past this node.', 'It must not be read again.', 'head grows by one, to the next waiting node.', 'Forgetting this loops forever.', 'Advancing a queue head.'),
      N(14, 'Remembers this original node.', 'The final check needs every original node to compare against.', 'add puts the node object into the set.', 'Remembering values would not detect a shared node.', 'Collecting objects for an identity check.'),
      N(15, 'Visits each child of the original node.', 'Children are written in their given order.', 'for...of over cur.children.', 'An index loop works the same.', 'Expanding a node of an n-ary tree.'),
      N(16, 'Writes the child\'s value.', 'Only numbers go into the list, never nodes.', 'push adds kid.val.', 'Writing the node itself would let the copy share it.', 'Serialising values.'),
      N(17, 'Queues the child to write its children later.', 'Level order handles all of one level before the next.', 'push adds kid to the queue.', 'Recursing here would break level order.', 'Enqueuing in a breadth-first walk.'),
      N(19, 'Writes null to close this node\'s children.', 'A reader must know where one node\'s children end.', 'push adds null, even after a leaf.', 'A child count per node is another format.', 'The separator rule of the n-ary format.'),
      N(22, 'Declares fresh, the root of the copy.', 'It stays null for an empty tree.', 'Set once the list has a first value.', 'Building into a const would need the empty case handled first.', 'Holding the result of a rebuild.'),
      N(23, 'Sets the read position k to 2.', 'Entry 0 is the root and entry 1 its closing null; children lists start at 2.', 'k walks through the list once.', 'Starting at 1 would treat the root\'s null as an empty child list.', 'Parsing a serialised tree.'),
      N(24, 'Starts counting the new nodes made.', 'The count shows one new node per original node.', 'made grows with every node created.', 'The count is only for the picture; the answer does not need it.', 'Counting allocations.'),
      N(25, 'Checks whether the list has anything to rebuild.', 'An empty list means an empty tree: no copy to make.', 'list.length > 0.', 'Reading list[0] on an empty list gives undefined, a bad root.', 'Guarding the empty case of a parser.'),
      N(26, 'Creates the copy\'s root from the first number.', 'A brand-new object: the copy shares nothing with the original.', 'An object literal with the value and an empty children list.', 'Reusing root here would be a shallow copy.', 'Deserialising: making nodes from values.'),
      N(27, 'Counts the new root.', 'One node made so far.', 'made grows by one.', 'Counting at the end would need another walk.', 'Counting allocations.'),
      N(28, 'Starts a queue of copy nodes waiting for their children.', 'The lists in the input come in the same level order.', 'A one-element array with the copy\'s root.', 'A stack would hand children to the wrong parents.', 'Rebuilding a level-order tree.'),
      N(29, 'Resets head to read the new queue from the start.', 'The first pass left head at the end of its own queue.', 'head = 0 before the rebuild pass.', 'A second variable would also work.', 'Reusing a pointer for a new queue.'),
      N(30, 'Keeps going while the list has unread entries.', 'Every group of children must be attached to its parent.', 'k < list.length.', 'Counting groups instead is more bookkeeping.', 'The main loop of a parser.'),
      N(31, 'Takes the copy node whose children come next.', 'Groups in the list appear in the same order as nodes in the queue.', 'cur = built[head].', 'shift() gives the same node.', 'Matching groups to parents in level order.'),
      N(32, 'Moves to the next waiting parent.', 'This parent is about to receive its whole group.', 'head grows by one, to the next waiting node.', 'Forgetting this gives every group to one parent.', 'Advancing a queue head.'),
      N(33, 'Reads values until the null that closes this group.', 'Each value before the null is a child of cur.', 'Stops at null or at the end of the list.', 'Splitting the list into groups first takes an extra pass.', 'Reading one group of a serialised list.'),
      N(34, 'Creates a brand-new node for this child.', 'It is made from a number, so it cannot be an original node.', 'An object literal with list[k] and no children yet.', 'Copying an original node by reference would share it.', 'Deserialising: making nodes from values.'),
      N(35, 'Attaches the new node to its parent.', 'The copy must have the same shape as the original.', 'push adds kid to cur.children.', 'Storing parent indices instead would need another conversion.', 'Building a tree top-down.'),
      N(36, 'Queues the new node to receive its own children later.', 'Its group appears later in the list.', 'push adds kid to built.', 'A stack would attach groups to the wrong nodes.', 'Rebuilding level by level.'),
      N(37, 'Counts the new node.', 'One more node made.', 'made grows by one.', 'Counting is optional; it shows one node per original.', 'Counting allocations.'),
      N(38, 'Moves past the value just used.', 'The next value may be another child or the closing null.', 'k grows by one, to the next entry.', 'Forgetting this loops forever on one value.', 'Advancing a read position.'),
      N(40, 'Skips the null that closed this group.', 'The next group belongs to the next parent.', 'k grows by one past the null.', 'Not skipping it would end the next group immediately.', 'Consuming a separator.'),
      ...outNotes({ serial: 43, shared: 44, ifFresh: 45, rootVal: 46, rootNull: 47, again: 48, loop: 50, take: 51, step: 52, check: 53, kids: 54, pushKid: 55, queueKid: 56, close: 58, trim: 61, pop: 62, ret: 64 }),
      N(49, 'Resets head to read the copy\'s queue from the start.', 'The rebuild pass left head at the end of its own queue.', 'head = 0 before the last pass.', 'A separate variable would also work.', 'Reusing a pointer for a new queue.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three level-order passes (write the list, rebuild from it, write the copy out) each touch every node once. The list, the queues and the copy take O(n) memory, more than the direct copy needs.' },
  },
  optimal: {
    name: 'Copy each node, then its children (recursive DFS)',
    idea: 'clone(node) makes one new node with the same value, then calls itself on each child in order and attaches the results. Every original node is visited once and produces exactly one new node, so the copy has the same shape and shares nothing. The copy is then written out level by level and checked against the originals.',
    watch: ['node.val', 'made', 'serial', 'head', 'cur.val', 'kid.val', 'shared'],
    listing: `function solve({ root }) {
  const originals = new Set();
  let made = 0;
  function clone(node) {
    if (node === null) {
      return null;
    }
    originals.add(node);
    const copy = { val: node.val, children: [] };
    made++;
    for (const child of node.children) {
      copy.children.push(clone(child));
    }
    return copy;
  }
  const fresh = clone(root);
  const serial = [];
  let shared = false;
  let cur = null;
  let kid = null;
  let head = 0;
  if (fresh !== null) {
    serial.push(fresh.val);
    serial.push(null);
    const again = [fresh];
    while (head < again.length) {
      cur = again[head];
      head++;
      shared = shared || originals.has(cur);
      for (kid of cur.children) {
        serial.push(kid.val);
        again.push(kid);
      }
      serial.push(null);
    }
  }
  while (serial.length > 0 && serial[serial.length - 1] === null) {
    serial.pop();
  }
  return { serial, deepCopy: !shared };
}`,
    notes: [
      header,
      N(2, 'Starts an empty set of the original nodes.', 'The final check needs them to prove the copy reuses none.', 'A Set compares objects by identity.', 'An array with includes works but searches more slowly.', 'Remembering objects by identity.'),
      N(3, 'Starts counting the new nodes made.', 'The count shows exactly one new node per original node.', 'made grows inside clone.', 'Only for the picture; the answer does not need it.', 'Counting allocations.'),
      N(4, 'Defines clone, which copies the subtree under node.', 'A subtree\'s copy is a new node plus copies of its child subtrees: the same problem, smaller.', 'It returns the new node (or null for no node).', 'An explicit stack of (original, copy) pairs avoids deep recursion on a long chain.', 'Recursive copying of a tree or nested object.'),
      N(5, 'Checks for a missing node.', 'Only the root can be null here (an empty tree).', 'node === null is true only for an empty tree.', 'Checking before every call instead spreads the test around.', 'The base case of a recursive copy.'),
      N(6, 'Returns null: there is nothing to copy.', 'The copy of an empty tree is an empty tree.', 'return null ends this call.', 'Returning an empty node would invent a node that was not there.', 'The base case of a recursion.'),
      N(8, 'Remembers this original node.', 'The proof step later compares the copy against every original.', 'add puts the node object into the set.', 'Remembering values would not catch a shared node.', 'Collecting objects for an identity check.'),
      N(9, 'Creates the new node with the same value.', 'A fresh object literal is never the same object as the original.', 'val copied; children starts empty and is filled below.', 'Writing copy = node would be a shallow copy, sharing everything.', 'The heart of a deep copy.'),
      N(10, 'Counts the new node.', 'One original visited, one copy made.', 'made grows by one per call.', 'Counting the originals instead gives the same number.', 'Counting allocations.'),
      N(11, 'Visits each child of the original node, in order.', 'Every child subtree must be copied too, keeping the order.', 'for...of over node.children.', 'node.children.map(clone) does the same in one line.', 'Recursing over an n-ary node\'s children.'),
      N(12, 'Copies the child subtree and attaches the copy.', 'The copy of a child belongs under the copy of its parent.', 'clone(child) returns the child\'s new subtree; push attaches it.', 'Attaching child itself would share the original subtree.', 'Building the copy on the way back up.'),
      N(14, 'Returns the finished copy of this subtree.', 'The caller attaches it to its own copy.', 'copy now has all its children.', 'Returning before the loop would give a copy with no children.', 'Returning a result from a recursive builder.'),
      N(16, 'Copies the whole tree from the root.', 'This single call does all the copying.', 'fresh is the copy\'s root, or null for an empty tree.', 'A queue-based copy with a map from original to copy is the iterative choice.', 'Starting a recursive procedure.'),
      ...outNotes({ serial: 17, shared: 18, ifFresh: 22, rootVal: 23, rootNull: 24, again: 25, loop: 26, take: 27, step: 28, check: 29, kids: 30, pushKid: 31, queueKid: 32, close: 34, trim: 37, pop: 38, ret: 40 }),
      N(19, 'Declares cur, the copy node being written.', 'Declared once so the trace can show it in every step.', 'Holds each copy node in turn.', 'A const inside the loop would hide it between passes.', 'Loop variables declared up front.'),
      N(20, 'Declares kid, a child of cur.', 'Visible to the trace throughout.', 'Holds each child in turn.', 'A const in the loop header would vanish between loops.', 'Loop variables declared up front.'),
      N(21, 'Declares head, the queue\'s read position.', 'The level-order writing reads its queue by position.', 'It starts at 0, the front of the queue.', 'Using shift() would need no head but costs more.', 'An array used as a queue.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'clone visits each of the n nodes once and makes one new node for it; writing the copy out is one more pass. The copy takes O(n), the recursion depth is up to the tree height (n on a chain).' },
  },
  teaching: {
    statement: 'Given the root of a tree in which each node has a value and any number of children (an n-ary tree), make a deep copy: a new tree with the same values and shape in which every node is a newly made node. Return the copy written out in level order, together with a flag confirming that no node of the copy is a node of the original.',
    inputFormat: 'tree: the root value, null, then each node\'s children in level order, every list of children closed by null (trailing nulls may be dropped). "null" alone is the empty tree.',
    outputFormat: 'The copy written in the same level-order form, then "deep copy: yes" when no copy node is one of the original nodes (it would say "no" for a shallow copy).',
    intuition: 'A copy of a subtree is a new node with the same value whose children are copies of the original\'s child subtrees. That is the same task on smaller trees, so recursion copies everything with one new node per original node.',
    bruteForce: 'Write the tree out as numbers (its level-order list), then build a new tree from that list as a parser would: O(n) time but two extra passes and an extra list.',
    optimal: 'Recursive DFS copy: make the new node, copy each child subtree, attach in order: O(n) time, O(height) extra stack.',
    edgeCases: ['Empty tree (root is null): the copy is empty too.', 'A single node with no children.', 'A chain (each node has one child): recursion depth equals the number of nodes.', 'A node with many children: their order must be kept.'],
    mistakes: ['Assigning copy.children = node.children, which shares the original children (a shallow copy).', 'Losing the order of children by copying them through a set or a map.', 'Forgetting the null that closes each list of children when writing the level-order form.'],
    hints: ['How is the copy of a subtree related to the copies of its child subtrees?', 'How can you show a copy is deep and not just equal in value?'],
    interview: 'Clarify that a deep copy means no shared nodes, and ask about depth (recursion limit). Give the recursive copy, then mention the BFS version with a map from original node to copy, which also handles graphs with shared nodes.',
  },
  examples: [
    { name: 'Root with three children, one with its own', raw: { tree: '8, null, 4, 9, 2, null, 11, 7' }, why: 'Children lists of different lengths, and the last two nodes are leaves whose closing nulls are trimmed.' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'There is nothing to copy; the copy is empty and trivially shares nothing.' },
    { name: 'A chain of four', raw: { tree: '5, null, 6, null, 7, null, 3' }, why: 'Each node has one child, so the recursion goes as deep as the tree has nodes.' },
    { name: 'Single node', raw: { tree: '42' }, why: 'The smallest non-empty tree: a root with no children.' },
    { name: 'Wide middle level', raw: { tree: '1, null, 2, 3, null, 10, 12, 14, null, 20' }, why: 'Node 2 has three children and node 3 one, so groups must be handed to the right parents.' },
  ],
  generate(rand) {
    const n = rand() < 0.08 ? 0 : randInt(rand, 1, MAX_NODES);
    if (n === 0) return { tree: 'null' };
    const pool = Array.from({ length: MAX_VAL }, (_, k) => k + 1);
    const nodes: NNode[] = [];
    for (let k = 0; k < n; k++) {
      const j = randInt(rand, k, MAX_VAL - 1);
      [pool[k], pool[j]] = [pool[j] as number, pool[k] as number];
      const nd: NNode = { val: pool[k] as number, children: [] };
      if (k > 0) (nodes[randInt(rand, 0, k - 1)] as NNode).children.push(nd);
      nodes.push(nd);
    }
    return { tree: writeTree(nodes[0] ?? null) };
  },
});
