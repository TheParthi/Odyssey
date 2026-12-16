import type { Parsed, Viz } from '../../../types.js';
import { type Edge, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const MAX_NODES = 10;

type Token = number | null;

interface In {
  readonly tree: Token[];
  readonly p: number;
  readonly q: number;
}

const header = solveNote(
  'moves node p, with everything under it, to be the last child of node q, and returns the tree written in level order',
  'tree (the level-order list with null after each child group), p and q',
  'A plain function is enough; the tree is kept as a Map from each value to the list of its children.',
  'Moving a folder into another folder, or re-parenting a team in an organisation chart.',
);

/** Children lists of a level-order N-ary list (null closes each child group). Null if malformed. */
function decode(tree: ReadonlyArray<Token>): Map<number, number[]> | null {
  const kids = new Map<number, number[]>();
  const first = tree[0];
  if (typeof first !== 'number') return null;
  const queue = [first];
  let i = 2;
  while (queue.length > 0) {
    const x = queue.shift() as number;
    const mine: number[] = [];
    kids.set(x, mine);
    while (i < tree.length && tree[i] !== null) {
      mine.push(tree[i] as number);
      queue.push(tree[i] as number);
      i++;
    }
    i++;
  }
  return i >= tree.length ? kids : null;
}

/** Level-order list with null closing each child group, trailing nulls removed. */
function encode(root: number, kids: ReadonlyMap<number, ReadonlyArray<number>>): Token[] {
  const out: Token[] = [root, null];
  const queue = [root];
  while (queue.length > 0) {
    const x = queue.shift() as number;
    for (const c of kids.get(x) ?? []) {
      out.push(c);
      queue.push(c);
    }
    out.push(null);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.tree.filter((t) => t !== null).length;
  const kids = v['kids'] instanceof Map ? (v['kids'] as Map<number, number[]>) : new Map<number, number[]>();
  const edges: Edge[] = [...kids].flatMap(([a, cs]) => (Array.isArray(cs) ? cs.map((c) => [a, c] as Edge) : []));
  const marks = new Array<number | null>(n).fill(null);
  return graphViz(n, edges, {
    directed: true,
    current: at(v['x']) ?? at(v['up']),
    settled: [input.p, input.q],
    frontier: list(v['queue']).length > 0 ? list(v['queue']) : list(v['stack']),
    frontierLabel: Array.isArray(v['stack']) && list(v['queue']).length === 0 ? 'Stack' : 'Queue',
    dist: marks,
  });
}

/** Independent answer: node objects, a recursive search for parents, the move done on the objects. */
interface Obj {
  val: number;
  children: Obj[];
}
function oracleMove({ tree, p, q }: In): Token[] {
  const kids = decode(tree) ?? new Map<number, number[]>();
  const make = (v: number): Obj => ({ val: v, children: (kids.get(v) ?? []).map(make) });
  let root = make(tree[0] as number);
  const find = (o: Obj, v: number): Obj | null => {
    if (o.val === v) return o;
    for (const c of o.children) {
      const f = find(c, v);
      if (f !== null) return f;
    }
    return null;
  };
  const parentOf = (o: Obj, v: number): Obj | null => {
    for (const c of o.children) {
      if (c.val === v) return o;
      const f = parentOf(c, v);
      if (f !== null) return f;
    }
    return null;
  };
  const P = find(root, p) as Obj;
  const Q = find(root, q) as Obj;
  const pPar = parentOf(root, p);
  if (pPar !== Q) {
    if (find(P, q) !== null) {
      const qPar = parentOf(root, q) as Obj;
      qPar.children = qPar.children.filter((c) => c !== Q);
      if (pPar === null) root = Q;
      else pPar.children = pPar.children.map((c) => (c === P ? Q : c));
    } else if (pPar !== null) {
      pPar.children = pPar.children.filter((c) => c !== P);
    }
    Q.children.push(P);
  }
  const m = new Map<number, number[]>();
  const walk = (o: Obj): void => {
    m.set(o.val, o.children.map((c) => c.val));
    o.children.forEach(walk);
  };
  walk(root);
  return encode(root.val, m);
}

/** Notes for the decoding lines: kids Map, queue, i, x, the outer loop, the group loop. `par` adds the parent line. */
function decodeNotes(par: boolean): ReturnType<typeof N>[] {
  const k = par ? 2 : 0;
  const out = [
    N(2, 'Creates kids, a Map from each node value to the list of its children.', 'Moving a subtree is just editing two of these lists.', 'A Map keeps each value\'s list; children stay in their original order.', 'Node objects with child arrays work too, but a Map of plain lists is easy to show and to copy.', 'Holding a tree of any branching factor as an adjacency list.'),
    N(3 + k, 'Starts the decoding queue with the root, the first value.', 'Child groups in the list belong to nodes in the order those nodes appear.', 'tree[0] is the root; tree[1] is the null that closes its own group.', 'Reading the list with recursion would not match its level-by-level order.', 'Rebuilding a tree from a level-order list.'),
    N(4 + k, 'Sets i to 2, the first token after the root and its null.', 'The root\'s children start there.', 'i walks the list once, from left to right.', 'Splitting the list at nulls first would also work, with an extra array.', 'A read pointer into a serialised list.'),
    N(5 + k, 'Declares x, the node whose child group is being read (or written).', 'Each step can show which node is being handled.', 'Declared before the loops.', 'A const inside the loop would be hidden between passes.', 'The current node of a level-order pass.'),
    N(6 + k, 'Keeps going while some node still waits for its child group.', 'Every node owns exactly one group, possibly empty.', 'The queue empties after the last node.', 'Stopping when i passes the end would miss leaves at the end whose empty groups were trimmed.', 'The main loop of level-order decoding.'),
    N(7 + k, 'Takes the next node in level order.', 'The next group in the list belongs to it.', 'shift removes the first element.', 'An index into a list of seen nodes avoids the shift cost.', 'Dequeuing in a breadth-first pass.'),
    N(8 + k, 'Gives x an empty child list.', 'Leaves must have a list too, so later code can read it safely.', 'kids.set with a new array.', 'Creating lists only when a child appears would need checks later.', 'Initialising an adjacency entry.'),
    N(9 + k, 'Reads tokens until the null that closes x\'s group (or the end).', 'All values before that null are x\'s children, in order.', 'Stops at null or at the end of the list.', 'Trailing nulls are trimmed from the input, so the end also closes a group.', 'Reading one group of a delimited list.'),
    N(10 + k, 'Adds this value to x\'s child list.', 'It is the next child of x, left to right.', 'push keeps the original order.', 'Order matters: the output keeps every child in its place.', 'Building child lists while decoding.'),
  ];
  if (par) {
    out.push(
      N(3, 'Creates parent, a Map from each node to its parent.', 'Climbing from q towards the root needs parents, and so does detaching p.', 'Filled during decoding at no extra pass.', 'Scanning every child list each time a parent is needed is what the brute force does.', 'Keeping parent links beside child lists.'),
      N(4, 'Gives the root the parent null.', 'Climbing stops at null, and a root p is recognised by it.', 'parent.set(root, null).', 'A missing key would also give undefined; null is clearer.', 'Marking the root of a tree.'),
      N(13, 'Records x as the parent of this child.', 'It is known right now, at no extra cost.', 'parent.set(child, x).', 'Finding it later would need a scan of all lists.', 'Recording parent links while building a tree.'),
    );
  }
  out.push(
    N(11 + k + (par ? 1 : 0), 'Queues the child so its own group is read later.', 'Groups appear in the same level order as the nodes.', 'push adds it to the back.', 'Pushing to the front would read groups in the wrong order.', 'Enqueuing in a breadth-first pass.'),
    N(12 + k + (par ? 1 : 0), 'Moves to the next token.', 'The current one has been used.', 'i grows by one each time.', 'Nothing else advances the read pointer.', 'Advancing a read pointer.'),
    N(14 + k + (par ? 1 : 0), 'Skips the null that closed this group.', 'The next token starts the next node\'s group.', 'i grows by one past the separator.', 'Forgetting this would make every later group look empty.', 'Stepping over a delimiter.'),
  );
  return out;
}

/** Notes for the move: `at` is the line of the first if; `qpLine` is the separate qp line (optimal only). */
function moveNotes(at: number, qpLine: boolean): ReturnType<typeof N>[] {
  const d = qpLine ? 1 : 0;
  const out = [
    N(at, 'Checks for the hard case: q lies under p, and p is not already q\'s child.', 'Moving p under q would then cut q (and p) off from the rest of the tree, so q must first take p\'s place.', 'Both conditions must hold.', 'If p is already a child of q nothing changes, so that case is ruled out first.', 'Re-parenting without creating a cycle.'),
    N(at + 1 + d, 'Removes q from its parent\'s child list.', 'q is about to move up into p\'s old place.', 'filter keeps every child except q, in order.', 'splice at indexOf(q) would edit the list in place instead.', 'Detaching a node from its parent.'),
    N(at + 2 + d, 'Checks whether p was the root.', 'Then there is no parent list to put q into: q becomes the root.', 'p\'s parent is null only for the root.', 'Comparing p with root works too.', 'Special-casing the root.'),
    N(at + 3 + d, 'Makes q the new root.', 'q takes p\'s place, and p\'s place was the top.', 'A plain assignment of the value.', 'The output is written from root, so this is all that is needed.', 'Replacing the root of a tree.'),
    N(at + 5 + d, 'Puts q into p\'s parent\'s list exactly where p was.', 'q takes p\'s place, keeping the order of p\'s siblings.', 'indexOf finds p\'s slot; the slot gets q.', 'Appending q at the end would move it among its new siblings.', 'Replacing one child with another in place.'),
    N(at + 7 + d, 'Adds p as the last child of q.', 'The move is complete: p and its subtree hang under q.', 'push appends to q\'s list.', 'The problem asks for the last position, not the first.', 'Attaching a subtree.'),
    N(at + 8 + d, 'Otherwise, if p is not already q\'s child, does the simple move.', 'q is not under p, so detaching p cannot cut q off.', 'Reached only when the hard case did not apply.', 'When p is already q\'s child, neither branch runs and the tree is unchanged.', 'The common case of re-parenting.'),
    N(at + 9 + d, 'Removes p from its parent\'s child list.', 'p is leaving its old place.', 'filter keeps every other child, in order.', 'p cannot be the root here, because the root has everything under it.', 'Detaching a node from its parent.'),
    N(at + 10 + d, 'Adds p as the last child of q.', 'p and its whole subtree now hang under q.', 'push appends to q\'s list.', 'The subtree moves as a unit: only one list entry changes.', 'Attaching a subtree.'),
  ];
  if (qpLine) out.push(N(at + 1, 'Looks up q\'s parent.', 'q is taken out of its parent\'s list next.', 'One Map lookup, recorded while decoding.', 'The brute force scans every list to find it.', 'Using stored parent links.'));
  return out;
}

/** Notes for the encoding lines, starting at `at` (out = [root, null]). */
function encodeNotes(at: number): ReturnType<typeof N>[] {
  return [
    N(at, 'Starts the output with the root and the null after it.', 'That is how the format begins: the root alone, then its children\'s group.', 'An array literal with two entries.', 'Writing the root later would need a special case in the loop.', 'Serialising a tree in level order.'),
    N(at + 1, 'Puts the root in the (now empty) queue.', 'Child groups are written in level order, starting from the root.', 'The decoding queue is empty again, so it is reused.', 'A second queue variable would also work.', 'Seeding a breadth-first pass.'),
    N(at + 2, 'Keeps writing while nodes wait in the queue.', 'Every node writes one group, possibly empty.', 'The queue empties after the last node.', 'Recursion would write groups depth-first, which is a different format.', 'The main loop of level-order encoding.'),
    N(at + 3, 'Takes the next node in level order.', 'Its group is written next.', 'shift removes the first element.', 'An index pointer avoids the shift cost.', 'Dequeuing in a breadth-first pass.'),
    N(at + 4, 'Walks x\'s children in order.', 'Each one is written into x\'s group.', 'kids.get(x) is the current child list.', 'Sorting children would change the tree\'s meaning.', 'Visiting the children of a node.'),
    N(at + 5, 'Writes the child\'s value.', 'It belongs to x\'s group.', 'push appends to the output.', 'Building a string directly would make the trailing-null trim harder.', 'Serialising a node.'),
    N(at + 6, 'Queues the child.', 'Its own group must follow later, in level order.', 'push adds it to the back.', 'Same order as decoding, so decode and encode match.', 'Enqueuing in a breadth-first pass.'),
    N(at + 8, 'Writes the null that closes x\'s group.', 'The reader must know where x\'s children end.', 'push(null) at the end of the group.', 'Writing a child count instead is a different format.', 'Writing a group delimiter.'),
    N(at + 10, 'Checks whether the output ends with a null.', 'Trailing nulls only close empty groups of the last leaves; the format leaves them out.', 'Looks at the last entry.', 'Keeping them is harmless but not the standard form.', 'Normalising a serialised list.'),
    N(at + 11, 'Drops that trailing null.', 'The output should be the shortest correct list.', 'pop removes the last entry.', 'slice with a computed end would do it in one go.', 'Trimming a serialised list.'),
    N(at + 13, 'Returns the tree as a level-order list.', 'Plain values are easy to compare and print.', 'Numbers and nulls only.', 'Returning the Map would hide the order of the levels.', 'Serialising a result for output.'),
  ];
}

function parseTree(raw: string | undefined): Parsed<Token[]> {
  const text = (raw ?? '').trim().replace(/^\[|\]$/g, '');
  const parts = text.split(/[\s,]+/).filter((s) => s.length > 0);
  if (parts.length === 0) return err('tree', 'Enter the tree in level order, like 0, null, 1, 2, null, 3: the root, null, then each node\'s children followed by null.');
  const tokens: Token[] = [];
  for (const s of parts) {
    if (/^null$/i.test(s)) tokens.push(null);
    else if (/^\d+$/.test(s)) tokens.push(Number(s));
    else return err('tree', `"${s}" is not a node value or null.`);
  }
  while (tokens.length > 0 && tokens[tokens.length - 1] === null) tokens.pop();
  const values = tokens.filter((t): t is number => t !== null);
  const n = values.length;
  if (n < 2) return err('tree', 'The tree needs at least 2 nodes.');
  if (n > MAX_NODES) return err('tree', `${S(n)} nodes is over the limit of ${S(MAX_NODES)}.`);
  if (tokens[0] === null) return err('tree', 'The list must start with the root value, not null.');
  if (tokens[1] !== null) return err('tree', 'The root must be followed by null, which closes the root\'s own group; then come its children.');
  const seen = new Set<number>();
  for (const v of values) {
    if (v >= n) return err('tree', `With ${S(n)} nodes the values must be 0 to ${S(n - 1)}; ${S(v)} is out of range.`);
    if (seen.has(v)) return err('tree', `The value ${S(v)} appears twice; every node needs its own value.`);
    seen.add(v);
  }
  if (decode(tokens) === null) return err('tree', 'There are more child groups than nodes to own them: check the nulls.');
  return { ok: true, input: tokens };
}

export const moveSubTreeOfNAryTree = problem<In, Token[]>({
  id: 'move-sub-tree-of-n-ary-tree',
  title: 'Move Sub-Tree of N-Ary Tree',
  source: restCredit(903, 'Move Sub-Tree of N-Ary Tree', [
    tufPage('move-sub-tree-of-n-ary-tree', 'Move Sub-Tree of N-Ary Tree'),
    doocs(1516, 'Move Sub-Tree of N-Ary Tree'),
    leetcode('move-sub-tree-of-n-ary-tree', 1516, 'Move Sub-Tree of N-Ary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0903'],
  fields: [
    { name: 'tree', label: 'Tree (level order)', hint: `The root, then null, then each node's children in level order, each group closed by null. Values 0 to n − 1, each once; 2 to ${S(MAX_NODES)} nodes.` },
    { name: 'p', label: 'Node to move, p', hint: 'A value present in the tree.' },
    { name: 'q', label: 'New parent, q', hint: 'A value present in the tree, different from p.' },
  ],
  limits: `2–${S(MAX_NODES)} nodes with the values 0 to n − 1, each used once; p and q are different values in the tree. (The original allows up to 1000 nodes with any distinct values; small labels let the picture name every node.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw['tree']);
    if (!t.ok) return t;
    const n = t.input.filter((x) => x !== null).length;
    const p = intValue(raw['p'], 'p', 0, n - 1);
    if (!p.ok) return p;
    const q = intValue(raw['q'], 'q', 0, n - 1);
    if (!q.ok) return q;
    if (p.input === q.input) return err('q', 'q must be a different node from p.');
    return { ok: true, input: { tree: t.input, p: p.input, q: q.input } };
  },
  oracle: oracleMove,
  format: (o) => `[${o.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`,
  pic,
  brute: {
    name: 'Scan every child list for parents, search p\'s subtree for q',
    idea: 'Rebuild the child lists from the level-order list. Find the parents of p and q by checking every child list, and find out whether q lies under p by searching all of p\'s subtree. Then apply the move and write the tree back out.',
    watch: ['x', 'i', 'queue', 'kids', 'v', 'pp', 'qp', 'stack', 'under', 'root', 'c', 'out'],
    listing: `function solve({ tree, p, q }) {
  const kids = new Map();
  const queue = [tree[0]];
  let i = 2;
  let x = 0;
  while (queue.length > 0) {
    x = queue.shift();
    kids.set(x, []);
    while (i < tree.length && tree[i] !== null) {
      kids.get(x).push(tree[i]);
      queue.push(tree[i]);
      i++;
    }
    i++;
  }
  let root = tree[0];
  let pp = null;
  let qp = null;
  for (const [v, list] of kids) {
    if (list.includes(p)) {
      pp = v;
    }
    if (list.includes(q)) {
      qp = v;
    }
  }
  let under = false;
  const stack = [p];
  while (stack.length > 0) {
    x = stack.pop();
    if (x === q) {
      under = true;
    }
    stack.push(...kids.get(x));
  }
  if (pp !== q && under) {
    kids.set(qp, kids.get(qp).filter((c) => c !== q));
    if (pp === null) {
      root = q;
    } else {
      kids.get(pp)[kids.get(pp).indexOf(p)] = q;
    }
    kids.get(q).push(p);
  } else if (pp !== q) {
    kids.set(pp, kids.get(pp).filter((c) => c !== p));
    kids.get(q).push(p);
  }
  const out = [root, null];
  queue.push(root);
  while (queue.length > 0) {
    x = queue.shift();
    for (const c of kids.get(x)) {
      out.push(c);
      queue.push(c);
    }
    out.push(null);
  }
  while (out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}`,
    notes: [
      header,
      ...decodeNotes(false),
      N(16, 'Remembers the root, which may change.', 'If p is the root, q becomes the new root.', 'The first value of the list.', 'Recomputing the root at the end would need parent links.', 'Tracking the entry point of a tree that is being edited.'),
      N(17, 'Declares pp, the parent of p (null if p is the root).', 'p must be taken out of its parent\'s list, or replaced in it.', 'Found by the scan below.', 'A parent Map built while decoding would make this a lookup.', 'Finding a node\'s parent in a tree stored as child lists.'),
      N(18, 'Declares qp, the parent of q.', 'In the hard case q is taken out of its parent\'s list.', 'Found by the same scan.', 'Searching again later would cost another pass.', 'Finding a node\'s parent in a tree stored as child lists.'),
      N(19, 'Walks every node v with its child list.', 'Whichever list contains p (or q) belongs to its parent.', 'for … of over the Map gives [value, list] pairs.', 'This full scan is the cost the parent Map removes.', 'Searching child lists for a parent.'),
      N(20, 'Checks whether p is one of v\'s children.', 'Then v is p\'s parent.', 'includes scans the list.', 'A Set per node would make this O(1) but loses the order.', 'Membership test in a child list.'),
      N(21, 'Records v as p\'s parent.', 'Needed to detach or replace p.', 'A plain assignment of the value.', 'Breaking out early would skip the search for q.', 'Recording a found parent.'),
      N(23, 'Checks whether q is one of v\'s children.', 'Then v is q\'s parent.', 'includes scans the list.', 'Searching once for both values saves a second pass.', 'Membership test in a child list.'),
      N(24, 'Records v as q\'s parent.', 'Needed when q must leave its parent in the hard case.', 'A plain assignment of the value.', 'The root has no parent, so qp stays null for it.', 'Recording a found parent.'),
      N(27, 'Declares under: whether q lies inside p\'s subtree.', 'That decides whether q has to take p\'s place first.', 'Starts false; the search below may set it.', 'Climbing from q to the root is the faster check.', 'A flag set by a search.'),
      N(28, 'Starts a stack with p.', 'Searching all of p\'s subtree tells whether q is in it.', 'A one-element array used as a stack.', 'A queue gives the same set of nodes in another order.', 'Seeding a depth-first search.'),
      N(29, 'Keeps searching while nodes wait on the stack.', 'Every node under p is looked at.', 'Ends when the stack is empty.', 'Stopping as soon as q is found would save steps.', 'The main loop of an iterative depth-first search.'),
      N(30, 'Takes the top node off the stack.', 'It is the next node of p\'s subtree to check.', 'pop removes the last element.', 'shift would make this a breadth-first search.', 'Popping in a depth-first search.'),
      N(31, 'Checks whether this node is q.', 'Finding q means q lies under p.', 'A plain comparison.', 'Comparing against a Set of targets would generalise this.', 'The goal test of a search.'),
      N(32, 'Notes that q is under p.', 'The hard case of the move applies.', 'Sets the flag to true.', 'Returning early is impossible here; the move still has to happen.', 'Recording a search result.'),
      N(34, 'Pushes all of x\'s children onto the stack.', 'They are part of p\'s subtree too.', 'Spread syntax pushes every child at once.', 'A loop with one push per child does the same in more steps.', 'Expanding a node in a depth-first search.'),
      ...moveNotes(36, false),
      ...encodeNotes(48),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Decoding, the scan of all child lists, the subtree search and the re-encoding each touch every node a constant number of times; the Map, queue and stack take O(n).' },
  },
  optimal: {
    name: 'Record parents while decoding, climb from q',
    idea: 'Record every node\'s parent while the child lists are being read, so no list ever has to be searched for a parent. Whether q lies under p is then a climb from q towards the root that stops at p or at the root: O(depth) instead of a search of p\'s whole subtree.',
    watch: ['x', 'i', 'queue', 'kids', 'parent', 'up', 'under', 'pp', 'qp', 'root', 'c', 'out'],
    listing: `function solve({ tree, p, q }) {
  const kids = new Map();
  const parent = new Map();
  parent.set(tree[0], null);
  const queue = [tree[0]];
  let i = 2;
  let x = 0;
  while (queue.length > 0) {
    x = queue.shift();
    kids.set(x, []);
    while (i < tree.length && tree[i] !== null) {
      kids.get(x).push(tree[i]);
      parent.set(tree[i], x);
      queue.push(tree[i]);
      i++;
    }
    i++;
  }
  let root = tree[0];
  let under = false;
  let up = q;
  while (up !== null && !under) {
    under = up === p;
    up = parent.get(up);
  }
  const pp = parent.get(p);
  if (pp !== q && under) {
    const qp = parent.get(q);
    kids.set(qp, kids.get(qp).filter((c) => c !== q));
    if (pp === null) {
      root = q;
    } else {
      kids.get(pp)[kids.get(pp).indexOf(p)] = q;
    }
    kids.get(q).push(p);
  } else if (pp !== q) {
    kids.set(pp, kids.get(pp).filter((c) => c !== p));
    kids.get(q).push(p);
  }
  const out = [root, null];
  queue.push(root);
  while (queue.length > 0) {
    x = queue.shift();
    for (const c of kids.get(x)) {
      out.push(c);
      queue.push(c);
    }
    out.push(null);
  }
  while (out[out.length - 1] === null) {
    out.pop();
  }
  return out;
}`,
    notes: [
      header,
      ...decodeNotes(true),
      N(19, 'Remembers the root, which may change.', 'If p is the root, q becomes the new root.', 'The first value of the list.', 'Recomputing it at the end would need a search for the node with no parent.', 'Tracking the entry point of a tree that is being edited.'),
      N(20, 'Declares under: whether q lies inside p\'s subtree.', 'That decides whether q has to take p\'s place first.', 'Starts false; the climb below may set it.', 'Searching all of p\'s subtree is the brute-force way.', 'A flag set by a search.'),
      N(21, 'Starts the climb at q.', 'q is under p exactly when p is on q\'s route to the root.', 'up walks parent links upwards.', 'Starting at p and searching down visits the whole subtree.', 'Ancestor tests by climbing parent links.'),
      N(22, 'Climbs while there is a node and p has not been met.', 'Either p turns up or the climb passes the root.', 'parent of the root is null, which ends the loop.', 'Precomputed entry/exit times would answer in O(1), but need a full pass.', 'Testing ancestry in a rooted tree.'),
      N(23, 'Checks whether this node is p.', 'Meeting p means q sits in p\'s subtree.', 'A comparison stored in under.', 'An if with a break does the same with more lines.', 'The goal test of a climb.'),
      N(24, 'Moves up to the parent.', 'The next ancestor is checked on the next pass.', 'One lookup in the parent Map.', 'Each step is O(1) because parents were recorded while decoding.', 'Climbing a rooted tree.'),
      N(26, 'Looks up p\'s parent (null if p is the root).', 'p must be detached from it, or replaced in it.', 'One lookup in the parent Map.', 'The brute force scans every list to find it.', 'Using stored parent links.'),
      ...moveNotes(27, true),
      ...encodeNotes(40),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Decoding and re-encoding touch every node once; the ancestor test is a climb of at most the height, and every parent lookup is O(1). The Maps and queue take O(n).' },
  },
  teaching: {
    statement: 'A rooted tree where each node may have any number of children has distinct node values. Given two different nodes p and q, make p — together with everything under it — the last child of q, and return the resulting tree. If p is already a child of q, leave the tree as it is. If q lies somewhere under p, first lift q out of its own parent and put it exactly where p was (q becomes the root if p was the root), then hang p under q.',
    inputFormat: 'tree: the level-order list — the root, null, then each node\'s children in level order with a null after every group (trailing nulls may be left out). Values are 0 to n − 1, each once. p and q: two different values in the tree.',
    outputFormat: 'The new tree in the same level-order form, as a list of values and nulls with trailing nulls removed.',
    intuition: 'A move is an edit of two child lists: take p out of its parent\'s list and append it to q\'s. That breaks only when q is inside p\'s subtree, because then p would end up under its own descendant and the whole piece would float away. Putting q into p\'s old slot first keeps everything connected.',
    bruteForce: 'Decode the lists, find the parents of p and q by scanning every child list, decide "is q under p" by searching all of p\'s subtree, do the edit, re-encode. O(n) time, with full scans for each question.',
    optimal: 'Record each node\'s parent while decoding; then parents are lookups and "is q under p" is a climb from q that stops at p or the root. Still O(n) overall because decoding and encoding read every node, but the decision part drops to O(height).',
    edgeCases: ['p is already a child of q: the output equals the input (in its trimmed form).', 'p is the root: q is always under it, so q becomes the new root and p its last child.', 'q is a direct child of p: q leaves p\'s list and takes p\'s slot, then p hangs under q.', 'A skewed tree (a single chain): q under p is a long climb; the order of the chain changes.'],
    mistakes: ['Detaching p first when q is under p, which disconnects q from the root.', 'Appending q at the end of p\'s parent\'s list instead of putting it in p\'s exact slot.', 'Making p the first child of q instead of the last.', 'Forgetting the null after the root when writing the level-order list.'],
    hints: ['What goes wrong if you simply move p under q when q is a descendant of p?', 'How can you tell whether q is under p by walking upwards from q?'],
    interview: 'Ask for the three cases up front (already a child, q under p, neither) and where p goes among q\'s children. Building a parent map in the same pass as reading the tree keeps every later question O(1) or O(height); mention that the tree edit itself only touches two or three lists.',
  },
  examples: [
    { name: 'Plain move', raw: { tree: '0, null, 1, 2, null, 3, 4, null, 5', p: '4', q: '2' }, why: 'q is not under p: 4 leaves 1\'s list and becomes 2\'s last child, after 5.' },
    { name: 'Already a child', raw: { tree: '0, null, 1, 2, null, 3, 4, null, 5', p: '5', q: '2' }, why: '5 is already a child of 2, so nothing changes.' },
    { name: 'q under p', raw: { tree: '0, null, 1, 2, null, 3, 4, null, 5', p: '1', q: '3' }, why: '3 is under 1: 3 takes 1\'s slot in the root\'s list, then 1 (with 4) hangs under 3.' },
    { name: 'p is the root', raw: { tree: '2, null, 0, 1, null, null, 3', p: '2', q: '3' }, why: 'Moving the root under its own grandchild: 3 becomes the root and 2 its only child.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_NODES);
    const label = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = label[i] as number;
      label[i] = label[j] as number;
      label[j] = t;
    }
    const kids = new Map<number, number[]>(label.map((v) => [v, []]));
    const chain = rand() < 0.2;
    for (let i = 1; i < n; i++) {
      const par = label[chain ? i - 1 : randInt(rand, 0, i - 1)] as number;
      kids.get(par)?.push(label[i] as number);
    }
    const tree = encode(label[0] as number, kids);
    const p = randInt(rand, 0, n - 1);
    let q = randInt(rand, 0, n - 2);
    if (q >= p) q++;
    return { tree: tree.map((x) => (x === null ? 'null' : S(x))).join(', '), p: S(p), q: S(q) };
  },
});
