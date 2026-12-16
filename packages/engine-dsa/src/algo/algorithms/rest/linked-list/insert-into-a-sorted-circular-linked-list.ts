import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, doocs, leetcode, type Say, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
  readonly insertVal: number;
}

const MAX_N = 10;
const LIM = 1_000_000;

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);
const valOf = (n: Obj): number => (typeof n['val'] === 'number' ? n['val'] : 0);

/** The nodes reached from `start` by following `next`, stopping at null or at a node already seen. */
function walk(start: unknown): Obj[] {
  const out: Obj[] = [];
  const seen = new Set<Obj>();
  let p: unknown = start;
  while (isObj(p) && !seen.has(p) && out.length < 64) {
    seen.add(p);
    out.push(p);
    p = p['next'];
  }
  return out;
}

/** True when the walk from `chain[0]` comes back to `chain[0]` (a closed ring). */
const closes = (chain: ReadonlyArray<Obj>): boolean => {
  const last = chain[chain.length - 1];
  return last !== undefined && last['next'] === chain[0];
};

/**
 * Where a watched node (a separate copy) sits in the drawn list. On a ring the node is found by
 * matching the values read from it against the ring's values at every starting offset; in a ring
 * whose values are all equal the match is ambiguous and the first offset is used. Returns null for
 * a node that is not on the drawn list.
 */
function placeOf(x: unknown, vals: ReadonlyArray<number>, ring: boolean): number | null {
  if (!isObj(x)) return null;
  const chain = walk(x);
  const xs = chain.map(valOf);
  const len = vals.length;
  if (!ring) {
    if (closes(chain)) return null;
    const at = len - xs.length;
    return at >= 0 && xs.every((t, j) => t === vals[at + j]) ? at : null;
  }
  if (!closes(chain) || xs.length !== len) return null;
  for (let o = 0; o < len; o++) if (xs.every((t, j) => t === vals[(o + j) % len])) return o;
  return null;
}

/**
 * Draws the list that starts at `start`: a ring when the last node links back to the first (the
 * last node is marked "wraps→head"), otherwise a straight list. A node not yet on the list (the new
 * node before it is linked in) is drawn apart, with its link.
 */
function ringPic(start: unknown, marks: Readonly<Record<string, unknown>>, loose: unknown): Viz {
  const chain = walk(start);
  const vals = chain.map(valOf);
  const len = vals.length;
  const ring = closes(chain);
  const nodes: Array<{ id: number; value: number; next: number | null }> = vals.map((value, id) => ({ id, value, next: id + 1 < len ? id + 1 : ring ? 0 : null }));
  const m: Record<string, number | null> = {};
  if (ring && len > 0) m['wraps→head'] = len - 1;
  for (const [k, x] of Object.entries(marks)) {
    const at = placeOf(x, vals, ring);
    if (at !== null) m[k] = at;
  }
  if (isObj(loose) && placeOf(loose, vals, ring) === null && len > 0) {
    const to = loose['next'];
    nodes.push({ id: 99, value: valOf(loose), next: to === loose ? 99 : placeOf(to, vals, ring) });
    m['node'] = 99;
  } else if (isObj(loose)) {
    const at = placeOf(loose, vals, ring);
    if (at !== null) m['node'] = at;
  }
  return { kind: 'list', nodes, head: len > 0 ? 0 : null, marks: m };
}

/** The list being drawn: the head, or the new node when the list was empty, or (inside the constructor) the node being built. */
function startOf(v: Vars, key: string): unknown {
  if (isObj(v[key])) return v[key];
  if (v['this.val'] !== undefined) return { val: v['this.val'], next: v['this.next'] ?? null };
  return v['node'];
}

/** The ring read from just after its one drop (largest → smallest), so every correct insertion prints the same. */
function canonical(o: ReadonlyArray<number>): number[] {
  const n = o.length;
  let at = 0;
  for (let i = 0; i < n; i++) {
    if ((o[(i - 1 + n) % n] ?? 0) > (o[i] ?? 0)) {
      at = i;
      break;
    }
  }
  return [...o.slice(at), ...o.slice(0, at)];
}

const header = solveNote(
  'builds the sorted circular list, inserts insertVal so the ring stays sorted, and returns the ring\'s values read from its head',
  'values (the ring in order from its head; the last node links back to the first) and insertVal',
  'Writing the ListNode class in the listing shows what a node is: a value and one link forward.',
  'Keeping a round-robin schedule or a circular buffer of timestamps in order as new entries arrive.',
);

/** Building the ring: lines 2–12 in both versions. */
const buildNotes: LineNote[] = [
  N(2, 'Starts an empty list: head is null.', 'The list is built from the back, so the first node made becomes the tail.', 'null means "no node"; each new node will point to the old head.', 'Building from the front needs the tail from the start.', 'Turning an array into a linked list.'),
  N(3, 'Starts tail as null: no last node yet.', 'The tail is needed to close the ring once all nodes exist.', 'It is set by the first node made.', 'Walking to the end after building would also find it.', 'Remembering the end of a list while building it.'),
  N(4, 'Goes through the values from last to first.', 'Prepending in reverse order leaves the nodes in the given order.', 'i runs from values.length - 1 down to 0.', 'A forward loop would build the ring reversed.', 'Building a singly linked list by prepending.'),
  N(5, 'Makes a node for values[i] in front of the current head.', 'The new node becomes the head; its next is the list built so far.', 'new ListNode(value, head) runs the constructor below.', 'Setting next afterwards would take two lines.', 'Prepending to a linked list.'),
  N(6, 'Checks whether this is the first node made.', 'The first node made is the last node of the list.', 'tail is still null only on the first pass.', 'Checking i === values.length - 1 says the same.', 'Catching the first pass of a loop.'),
  N(7, 'Remembers this node as tail.', 'Its link will be pointed back at the head to close the ring.', 'tail takes head, the node just made.', 'Nothing simpler keeps the last node.', 'Saving the end of a list.'),
  N(10, 'Checks that the list is not empty.', 'An empty list has no tail to link back.', 'tail is null only when values is empty.', 'Testing head !== null says the same.', 'Guarding the empty case.'),
  N(11, 'Closes the ring: the tail now links back to the head.', 'This is the circular list the problem hands over.', 'tail.next takes head instead of null.', 'Leaving it null would give an ordinary list.', 'Turning a list into a ring.'),
];

/** The constructor lines, starting at the class line `at`. */
function classNotes(at: number): LineNote[] {
  return [
    N(at, 'Declares the ListNode class used by every node.', 'A node holds one value and one link forward; on a ring no link is ever null.', 'A constructor that stores the two fields; the class has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a linked list.'),
    N(at + 1, 'Starts building one node from a value and a link.', 'Every node, old or new, is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
    N(at + 2, 'Stores the node\'s value in this.val.', 'The value is what keeps the ring in sorted order.', 'A plain field assignment on the new object.', 'A different field name would work if used everywhere.', 'Setting a node\'s data.'),
    N(at + 3, 'Stores the link to the next node in this.next.', 'The links make the nodes a ring once the last one points back.', 'A plain field assignment.', 'A doubly linked node would also keep a link back, which is not needed here.', 'Setting a node\'s link.'),
  ];
}

/** Reading the ring back from `start` (5 lines then `}`), starting at line `at`. */
function readNotes(at: number, start: string): LineNote[] {
  return [
    N(at, `Starts out with ${start}'s value.`, 'A ring has no null to stop at, so the first value is taken before the walk.', `out begins as [${start}.val].`, 'A do-while loop would also read the first node first, but it is avoided here.', 'Reading a circular list into an array.'),
    N(at + 1, `Walks on from the node after ${start} until the walk comes back to ${start}.`, 'Coming back to the start is how a lap of a ring ends.', `p starts at ${start}.next and follows next.`, 'Testing p !== null would never stop on a ring.', 'Traversing a circular list exactly once.'),
    N(at + 2, 'Adds p\'s value to out.', 'Every node of the ring is read once, in order.', 'push appends p.val.', 'Building a string instead would make comparing harder.', 'Collecting values during a traversal.'),
    N(at + 4, 'Returns the ring\'s values in order.', 'They show where the new value landed and that the ring is still sorted.', 'out holds n + 1 values.', 'Returning the node itself (as the original API does) would be harder to check.', 'Reporting a changed list.'),
  ];
}

const CLASS = `class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`;

const BUILD = `  let head = null;
  let tail = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
    if (tail === null) {
      tail = head;
    }
  }
  if (tail !== null) {
    tail.next = head;
  }`;

/** Text for the constructor's link line: what the new node points to. */
function linkSay(at: number): Record<number, Say<In>> {
  return {
    [at]: (v) => {
      const next = v['this.next'];
      return isObj(next)
        ? `Stores the link to the next node in this.next: the new node ${S(v['this.val'])} now points to the node holding ${S(valOf(next))}.`
        : `Stores the link to the next node in this.next: the new node ${S(v['this.val'])} points to null for now.`;
    },
  };
}

/** True when the values, read round from the first, rise everywhere except at most one drop. */
function isSortedRing(xs: ReadonlyArray<number>): boolean {
  const n = xs.length;
  let drops = 0;
  for (let i = 0; i < n; i++) if ((xs[i] ?? 0) > (xs[(i + 1) % n] ?? 0)) drops++;
  return drops <= 1;
}

export const insertIntoASortedCircularLinkedList = problem<In, number[]>({
  id: 'insert-into-a-sorted-circular-linked-list',
  title: 'Insert into a Sorted Circular Linked List',
  source: restCredit(385, 'Insert into a Sorted Circular Linked List', [
    tufPage('insert-into-a-sorted-circular-linked-list', 'Insert into a Sorted Circular Linked List'),
    doocs(708, 'Insert into a Sorted Circular Linked List'),
    leetcode('insert-into-a-sorted-circular-linked-list', 708, 'Insert into a Sorted Circular Linked List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0385'],
  fields: [
    { name: 'values', label: 'Ring values, from the head', hint: '0 to 10 whole numbers from -1000000 to 1000000, separated by commas, in ring order from the head. Read round the ring they must be sorted (rising, with at most one drop back to the smallest). Leave empty for an empty list.' },
    { name: 'insertVal', label: 'Value to insert', hint: 'A whole number from -1000000 to 1000000.' },
  ],
  limits: '0–10 nodes, values and insertVal from -10^6 to 10^6; the values must form a sorted ring. (The original allows 50,000 nodes; ten keeps every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 0, max: MAX_N, lo: -LIM, hi: LIM });
    if (!v.ok) return v;
    if (!isSortedRing(v.input)) return err('values', 'Read round the ring, the values must rise, with at most one drop from the largest back to the smallest.');
    const x = intValue(raw['insertVal'], 'insertVal', -LIM, LIM);
    if (!x.ok) return x;
    return { ok: true, input: { values: v.input, insertVal: x.input } };
  },
  oracle({ values, insertVal }) {
    return [...values, insertVal].sort((a, b) => a - b);
  },
  format: (o) => {
    const c = canonical(o);
    return `${c.join(' → ')} → back to ${S(c[0] ?? '')}`;
  },
  pic: (v) => ringPic(startOf(v, 'head'), { tail: v['tail'], prev: v['prev'], cur: v['cur'], p: v['p'] }, v['node']),
  brute: {
    name: 'Copy out, sort, build a new ring',
    idea: 'Read every value off the ring into an array, add insertVal, sort, and build a brand-new circular list from the sorted values. The answer is always a sorted ring, but it costs O(n log n), uses O(n) extra memory and replaces every node instead of inserting one.',
    watch: ['head', 'tail', 'i', 'arr', 'p', 'first', 'last', 'out', 'this.val', 'this.next'],
    pic: (v) => ringPic(startOf(v, isObj(v['first']) ? 'first' : 'head'), { tail: v['tail'], p: v['p'], last: v['last'] }, null),
    say: linkSay(40),
    listing: `function solve({ values, insertVal }) {
${BUILD}
  const arr = [];
  if (head !== null) {
    arr.push(head.val);
    for (let p = head.next; p !== head; p = p.next) {
      arr.push(p.val);
    }
  }
  arr.push(insertVal);
  arr.sort((a, b) => a - b);
  let first = null;
  let last = null;
  for (let i = arr.length - 1; i >= 0; i--) {
    first = new ListNode(arr[i], first);
    if (last === null) {
      last = first;
    }
  }
  last.next = first;
  const out = [first.val];
  for (let p = first.next; p !== first; p = p.next) {
    out.push(p.val);
  }
  return out;
}
${CLASS}`,
    notes: [
      header,
      ...buildNotes,
      N(13, 'Starts arr, the values copied off the ring.', 'This version ignores the links and works on plain values.', 'arr starts as an empty array.', 'Reading the values into a list is what makes the sort possible.', 'Copying a linked structure into an array.'),
      N(14, 'Checks that the ring has nodes.', 'An empty list has nothing to copy.', 'head is null only for an empty list.', 'Without the check, head.val would fail on an empty list.', 'Guarding the empty case.'),
      N(15, 'Copies the head\'s value first.', 'On a ring the walk below starts after the head, so the head is read here.', 'push appends head.val.', 'A do-while loop would read it inside the loop, but it is avoided here.', 'Reading a circular list into an array.'),
      N(16, 'Walks round the ring until it comes back to the head.', 'Every other node is read once.', 'p starts at head.next and follows next until it equals head.', 'Testing p !== null would never stop on a ring.', 'Traversing a circular list exactly once.'),
      N(17, 'Copies p\'s value.', 'All values are needed for the sort.', 'push appends p.val.', 'Nothing simpler collects the values.', 'Collecting values during a traversal.'),
      N(20, 'Adds insertVal to the values.', 'The new ring must hold it as well.', 'push appends it at the end; the sort puts it in place.', 'Finding its place by hand would already be the optimal idea.', 'Adding an item before re-sorting.'),
      N(21, 'Sorts all values from smallest to largest.', 'A sorted array read round is a sorted ring.', 'sort with a - b orders numbers by value.', 'The default sort compares as text and would put -5 after 10.', 'Restoring order the expensive way.'),
      N(22, 'Starts the new list empty: first is null.', 'The new ring is built from the back like the original.', 'first will end up as the smallest value.', 'Reusing the old nodes is possible but more fiddly.', 'Turning an array into a linked list.'),
      N(23, 'Starts last as null: no last node yet.', 'The new ring must be closed at its last node.', 'Set by the first node made.', 'Walking to the end afterwards would also find it.', 'Remembering the end of a list while building it.'),
      N(24, 'Goes through the sorted values from last to first.', 'Prepending in reverse order keeps them sorted.', 'i runs from arr.length - 1 down to 0.', 'A forward loop would build the ring in falling order.', 'Building a singly linked list by prepending.'),
      N(25, 'Makes a node for arr[i] in front of first.', 'Each new node becomes the new front of the list.', 'new ListNode(value, first).', 'Setting next afterwards would take two lines.', 'Prepending to a linked list.'),
      N(26, 'Checks whether this is the first node made.', 'The first node made is the last node of the new list.', 'last is still null only on the first pass.', 'Checking i === arr.length - 1 says the same.', 'Catching the first pass of a loop.'),
      N(27, 'Remembers this node as last.', 'It will be linked back to first to close the ring.', 'last takes first, the node just made.', 'Nothing simpler keeps the last node.', 'Saving the end of a list.'),
      N(30, 'Closes the new ring: last links back to first.', 'The answer must be circular too.', 'last.next takes first; arr always has at least one value.', 'Leaving it null would return an ordinary list.', 'Turning a list into a ring.'),
      ...readNotes(31, 'first'),
      ...classNotes(37),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Copying the n values is O(n), sorting them O(n log n), and the new ring of n + 1 nodes takes O(n) memory.' },
  },
  optimal: {
    name: 'One lap with prev and cur',
    idea: 'Walk the ring with prev and cur = prev.next, looking at each gap between two neighbours. insertVal belongs in a gap where prev.val <= insertVal <= cur.val, or at the one place where the ring drops from its largest to its smallest value if insertVal is a new largest or smallest. If a whole lap finds neither (every value equal), any gap will do. Link the new node in between prev and cur: O(n) time, O(1) memory.',
    watch: ['head', 'tail', 'i', 'node', 'prev', 'cur', 'out', 'p', 'this.val', 'this.next'],
    say: { ...linkSay(42), 13: (_v, input) => `Makes the new node holding insertVal = ${S(input.insertVal)}, linked to nothing yet. It is drawn apart until it is spliced in.` },
    listing: `function solve({ values, insertVal }) {
${BUILD}
  const node = new ListNode(insertVal, null);
  if (head === null) {
    node.next = node;
    head = node;
  } else {
    let prev = head;
    let cur = head.next;
    while (cur !== head) {
      if (prev.val <= insertVal && insertVal <= cur.val) {
        break;
      }
      if (prev.val > cur.val && (insertVal >= prev.val || insertVal <= cur.val)) {
        break;
      }
      prev = cur;
      cur = cur.next;
    }
    node.next = cur;
    prev.next = node;
  }
  const out = [head.val];
  for (let p = head.next; p !== head; p = p.next) {
    out.push(p.val);
  }
  return out;
}
${CLASS}`,
    notes: [
      header,
      ...buildNotes,
      N(13, 'Makes the new node holding insertVal, linked to nothing yet.', 'It must exist before it can be linked into the ring.', 'new ListNode(insertVal, null).', 'Creating it only once its place is known works just as well.', 'Allocating the node to insert.'),
      N(14, 'Checks whether the list is empty.', 'With no nodes there is no gap to search; the new node becomes the whole ring.', 'head is null only for an empty list.', 'Without this check head.next below would fail.', 'Guarding the empty case.'),
      N(15, 'Links the new node to itself.', 'A ring of one node points back to itself.', 'node.next takes node.', 'Leaving it null would make a list that is not circular.', 'Making a one-node ring.'),
      N(16, 'Makes the new node the head.', 'The original API returns the new node when the list was empty.', 'head takes node.', 'Returning node directly would skip the shared read-back below.', 'Setting the head of a new list.'),
      N(18, 'Puts prev on the head.', 'prev and cur always sit on two neighbours: the gap being checked.', 'prev starts at the head.', 'Starting at the smallest value would need a lap to find it first.', 'Setting up a two-pointer walk on a list.'),
      N(19, 'Puts cur on the node after the head.', 'The first gap checked is between the head and its successor.', 'cur = head.next (the head itself on a one-node ring).', 'Starting cur at head would check a gap of a node with itself.', 'Setting up a two-pointer walk on a list.'),
      N(20, 'Keeps checking gaps until cur comes back round to the head.', 'After a full lap every gap except tail → head has been checked; that last gap is the fallback.', 'cur !== head compares node identities, not values.', 'Comparing values would stop early when values repeat.', 'Walking a ring exactly once.'),
      N(21, 'Checks whether insertVal fits between prev and cur in ordinary order.', 'Then putting it in this gap keeps the ring sorted.', 'prev.val <= insertVal <= cur.val, written as two comparisons joined by &&.', 'Using strict < would fail when insertVal equals a neighbour.', 'Finding the gap for a value in a sorted sequence.'),
      N(22, 'Stops: the gap is found.', 'prev and cur now surround the place for insertVal.', 'break leaves the while loop with prev and cur kept.', 'Linking the node right here would duplicate the linking lines.', 'Leaving a search as soon as it succeeds.'),
      N(24, 'Checks for the drop from largest to smallest, with insertVal a new largest or smallest.', 'At the drop, a value above the largest or below the smallest belongs between them.', 'prev.val > cur.val marks the drop; then insertVal >= prev.val or <= cur.val.', 'Finding the smallest node first and then inserting is another way, with two laps.', 'Handling the wrap-around point of a rotated sorted sequence.'),
      N(25, 'Stops: the wrap-around gap is the place.', 'prev is the largest value and cur the smallest.', 'break leaves the loop with prev and cur kept.', 'Continuing would miss the only place that keeps the order.', 'Leaving a search as soon as it succeeds.'),
      N(27, 'Moves prev to cur.', 'This gap did not fit; the next gap starts at cur.', 'prev takes the node cur is on.', 'Moving only cur would lose the left side of the gap.', 'Advancing a pair of neighbouring pointers.'),
      N(28, 'Moves cur to the next node.', 'prev and cur stay neighbours.', 'cur takes cur.next.', 'Nothing simpler moves along a ring.', 'Advancing a pair of neighbouring pointers.'),
      N(30, 'Links the new node to cur.', 'The new node will sit between prev and cur, so its next is cur.', 'node.next takes cur; the ring is not yet changed.', 'Doing this second would also work here, since cur is held in its own variable.', 'Linking a new node before splicing it in.'),
      N(31, 'Links prev to the new node: it is now in the ring.', 'prev used to point to cur; now it points to the new node, which points to cur.', 'prev.next takes node.', 'Changing prev.next first and losing cur is the classic splice bug, avoided by the saved cur.', 'Splicing a node into a linked list.'),
      ...readNotes(33, 'head'),
      ...classNotes(39),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most one lap of the ring checks n gaps; the insertion itself is two link changes and only a few pointers are kept.' },
  },
  teaching: {
    statement: 'A circular singly linked list is sorted in rising order when read round the ring, but the node you are given may be any node, not necessarily the smallest. Insert a new value so that the ring stays sorted, and return the node you were given. If the list is empty, make a ring of just the new node and return it. When several places keep the order, any of them is accepted.',
    inputFormat: 'values: the ring\'s values read from the given node round to the node before it (empty for an empty list). insertVal: the value to insert.',
    outputFormat: 'The ring after the insertion, read from its smallest value round to the largest, then "back to" the first. Every correct insertion gives the same ring.',
    intuition: 'Look at each pair of neighbours (prev, cur). The new value belongs where prev ≤ value ≤ cur, or at the single drop from the largest to the smallest when it is a new largest or smallest. If a full lap finds no such pair, all values are equal and any gap is fine.',
    bruteForce: 'Copy the values out, add the new one, sort, and build a new ring: O(n log n) time and O(n) memory, and every node is replaced.',
    optimal: 'One lap with prev and cur checking each gap, then splice the new node in: O(n) time, O(1) memory.',
    edgeCases: ['Empty list → the new node points to itself and is returned.', 'A single node → prev and cur are the same node and the new node goes right after it.', 'A new largest or smallest value → it goes at the drop between the largest and the smallest.', 'All values equal → no gap matches; it goes before the head after a full lap.', 'Negative values work the same; only the order matters.'],
    mistakes: ['Assuming the given node is the smallest.', 'Looping until cur is null: a ring has no null, so the loop never ends.', 'Missing the all-equal case, so the loop runs forever or never inserts.', 'Using strict comparisons, which skip a gap whose end equals the new value.'],
    hints: ['Between which two neighbours can the new value go? There are two different kinds of spot.', 'How do you know you have walked all the way round?', 'What if every value in the ring is the same?'],
    interview: 'Clarify that the given node may be anywhere and that duplicates are allowed. Walk through the three cases (ordinary gap, the wrap-around drop, no match after a full lap) and the empty list. Stress the stopping rule on a ring (back to the start, never null).',
  },
  examples: [
    { name: 'Ordinary gap, head not smallest', raw: { values: '6, 9, 2, 4', insertVal: '3' }, why: 'The ring is 2 → 4 → 6 → 9 read from its smallest; 3 goes between 2 and 4, a gap found only after walking past the drop.' },
    { name: 'New largest', raw: { values: '-3, 0, 8', insertVal: '11' }, why: '11 is above every value, so it goes at the drop between 8 and -3.' },
    { name: 'New smallest', raw: { values: '10, 20, 5', insertVal: '1' }, why: '1 is below every value, so it also goes at the drop between 20 and 5.' },
    { name: 'All values equal', raw: { values: '7, 7, 7', insertVal: '3' }, why: 'No gap matches during the lap; the new node goes before the head.' },
    { name: 'Empty list', raw: { values: '', insertVal: '-4' }, why: 'With no nodes, the new node forms a ring of one by pointing to itself.' },
    { name: 'One node', raw: { values: '12', insertVal: '12' }, why: 'A single node: prev and cur are the same node, and the new node goes right after it.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 7);
    const hi = rand() < 0.4 ? 5 : rand() < 0.5 ? 100 : LIM;
    const sorted = Array.from({ length: n }, () => randInt(rand, -hi, hi)).sort((a, b) => a - b);
    const turn = n === 0 ? 0 : randInt(rand, 0, n - 1);
    const values = [...sorted.slice(turn), ...sorted.slice(0, turn)];
    const pick = rand();
    const insertVal = pick < 0.3 && n > 0 ? (sorted[randInt(rand, 0, n - 1)] ?? 0) : pick < 0.5 ? randInt(rand, -LIM, LIM) : randInt(rand, -hi, hi);
    return { values: values.join(', '), insertVal: S(insertVal) };
  },
});
