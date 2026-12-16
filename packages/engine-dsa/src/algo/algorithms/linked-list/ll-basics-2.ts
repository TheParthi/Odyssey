import type { AlgorithmDef, Approach } from '../../types.js';
import {
  BUILD,
  COLLECT,
  N,
  READ,
  World,
  arrayRoundTrip,
  buildNotes,
  collectNotes,
  credit,
  err,
  fmtList,
  fnNote,
  genValues,
  parseNumber,
  parseValues,
  randInt,
  readNotes,
  solveFn,
  traceBuild,
  traceCollect,
  traceRead,
  VALUES_HINT,
} from './kit.js';
import { DBUILD, DREAD, DWorld, dbuildNotes, dllFnNote, dllRoundTrip, dreadNotes, traceDBuild, traceDRead } from './dll-kit.js';

/**
 * Odyssey Sheet linked-list basics, part 2 (positions 199–203 and 207–209): inserting at the
 * tail, at position k and before the node holding x; the length of a list and searching it; then
 * the first doubly linked list problems (building one from an array, deleting its tail and its
 * k-th node). Singly linked listings follow ./kit.ts; doubly linked ones follow ./dll-kit.ts,
 * whose answer is read back along the prev links so a broken prev pointer gives a wrong answer.
 */

const S = String;

interface ValsX {
  readonly values: number[];
  readonly x: number;
}
type Out = number[];

const emptyOkValues = { name: 'values', label: 'List values', hint: `${VALUES_HINT} Leave empty for an empty list.` };

// ───────────────────────────── 199 Insert at the tail ─────────────────────────────

const tailInsBrute = arrayRoundTrip<ValsX>({
  name: 'Copy to an array, push x, rebuild',
  idea: 'Copy every value into an array, push x onto its end and build a whole new list from it. Correct, but it recreates all n nodes when only the last node needed a new link.',
  params: 'values, x',
  does: 'returns the list values after a new node holding x is added at the end',
  takes: 'values and x',
  edit: '  arr.push(x);',
  editSyntax: [],
  editNotes: [
    N(10, 'Adds x after the last value of the array.', 'The new value must be the last one in the rebuilt list.', 'push appends at index arr.length, so nothing else moves.', 'The array makes the end easy to reach, at the price of copying everything first.', 'Appending to an array-based list.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values and rebuilding n + 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x }, t, w, arr) {
    arr.push(x);
    t.emit('push', 10, `Push ${S(x)} onto the end; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llInsertTail: AlgorithmDef<ValsX, Out> = {
  id: 'll-insert-tail',
  title: 'Insert at the tail of a linked list',
  source: credit(958, 'Insertion at the tail of Linked List', 199, 'insertion-at-the-tail-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0958'],
  optimalName: 'Walk to the last node and link the new one after it',
  approaches: [tailInsBrute],
  fields: [emptyOkValues, { name: 'x', label: 'x', hint: 'The value for the new last node, 0 to 100.' }],
  limits: '0–10 nodes, each value 0 to 100, and x from 0 to 100. (The original allows up to 1000 nodes; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    if (!values.ok) return values;
    const x = parseNumber(raw, 'x', 0, 100);
    if (!x.ok) return x;
    return { ok: true, input: { values: values.input, x: x.input } };
  },
  run({ values, x }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const id = values.length;
    w.add(id, x, null);
    t.emit('create', 6, `Create ${w.label(id)} with next = null; it is not linked to the list yet.`, w.viz({ head: w.head, node: id }), [['node', w.label(id)]]);
    const empty = w.head === null;
    t.emit('check', 7, empty ? 'head is null: the list is empty, so the new node will be the whole list.' : `head is ${w.label(w.head)}, so the last node has to be found first.`, w.viz({ head: w.head, node: id }), [['head', w.label(w.head)]]);
    if (empty) {
      w.head = id;
      t.emit('link', 8, `head now points at ${w.label(id)}, the only node.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    } else {
      let cur = w.head;
      t.emit('start', 10, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur, node: id }), [['cur', w.label(cur)]]);
      for (;;) {
        const nx = w.nextOf(cur);
        t.emit('check', 11, nx !== null ? `cur.next is ${w.label(nx)}, so cur is not the last node yet.` : `cur.next is null: ${w.label(cur)} is the last node.`, w.viz({ cur, node: id }), [['cur', w.label(cur)]]);
        if (nx === null) break;
        cur = nx;
        t.emit('advance', 12, `Move cur on to ${w.label(cur)}.`, w.viz({ cur, node: id }), [['cur', w.label(cur)]]);
      }
      const last = w.get(cur);
      if (last !== undefined) last.next = id;
      t.emit('link', 14, `${w.label(cur)}.next now points at ${w.label(id)}, which becomes the new tail.`, w.viz({ cur, node: id }), [['cur', w.label(cur)]]);
    }
    return traceRead(t, w, 16);
  },
  oracle: ({ values, x }) => values.concat([x]),
  format: fmtList,
  listing: solveFn(
    'values, x',
    BUILD,
    `  const node = { val: x, next: null };
  if (head === null) {
    head = node;
  } else {
    let cur = head;
    while (cur.next !== null) {
      cur = cur.next;
    }
    cur.next = node;
  }`,
    READ,
  ),
  syntaxLines: [5, 9, 13, 15, 19, 21],
  notes: [
    fnNote('returns the list values after a new node holding x is added at the end', 'values and x'),
    ...buildNotes(2),
    N(6, 'Creates the new node for x with nothing after it.', 'It will be the last node, and the last node always points at null.', 'An object literal { val, next } with next set to null.', 'Creating it first lets both branches below simply link it in.', 'Appending to any linked list.'),
    N(7, 'Checks whether the list is empty.', 'An empty list has no last node whose next pointer could be changed.', 'head === null means there are no nodes at all.', 'A dummy node in front of the head would remove this special case.', 'The empty-list case in list insertions.'),
    N(8, 'Makes the new node the head of the list.', 'In an empty list the new node is both the first and the last node.', 'head simply refers to the new node from now on.', 'Nothing else exists to link, so one assignment is enough.', 'Inserting into an empty list.'),
    N(10, 'Starts a pointer at the head to look for the last node.', 'A singly linked list only knows its head, so the end must be walked to.', 'cur begins at the first node and only moves forward.', 'A separate pointer keeps head untouched for the answer.', 'Walking to the end of a list.'),
    N(11, 'Keeps going while there is a node after cur.', 'When cur.next is null, cur is the last node and the place to attach.', 'The loop checks cur.next rather than cur, so it stops on the tail itself.', 'Checking cur !== null instead would walk off the end and lose the tail.', 'Finding the last node of a singly linked list.'),
    N(12, 'Moves cur one node further along.', 'The last node has not been reached yet.', 'cur.next is the node right after cur.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(14, 'Links the old tail to the new node.', 'That puts the new node after every existing node, at the end.', 'The old tail next changes from null to the new node, whose own next stays null.', 'One link change, instead of copying and rebuilding the whole list.', 'Appending a node once the tail is known.'),
    ...readNotes(16),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Without a tail pointer the walk to the last node visits all n nodes; the link itself is one assignment and only cur is kept.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list, which may be empty, and a value x. Add a new node holding x after the last node and return the resulting list.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100) and the value x (0 to 100).',
    outputFormat: 'The values of the new list, head first; it always ends with x.',
    intuition: 'The new node goes after the current last node, so that node must learn about it. Walk until the node whose next is null, then point its next at the new node.',
    bruteForce: 'Copy the values into an array, push x and rebuild every node: O(n) time and O(n) extra memory.',
    optimal: 'If the list is empty the new node is the head. Otherwise walk cur while cur.next is not null and set cur.next = node. O(n) time, O(1) extra memory.',
    edgeCases: ['An empty list: the new node becomes the head and the only node.', 'A single node: the loop never moves and the head gets the new next.', 'x = 0, or x equal to the old tail value, is an ordinary new node.'],
    mistakes: ['Looping while cur !== null, which ends with cur = null and nothing to link from.', 'Forgetting the empty list and reading head.next on null.', 'Giving the new node a next other than null, which makes the list continue past it.'],
    hints: ['Which existing node has to change for the new node to be at the end?', 'How do you recognise the last node of a list?', 'What should happen when there is no last node at all?'],
    interview: 'Mention that keeping a tail pointer makes appends O(1), which is how queues built on linked lists work; handle the empty list explicitly or with a dummy node.',
  },
  examples: [
    { name: 'Three nodes', raw: { values: '1, 2, 3', x: '4' }, why: 'cur walks to 3 and links the new 4 after it.' },
    { name: 'Empty list', raw: { values: '', x: '0' }, why: 'The new node becomes the head; x = 0 is ordinary.' },
    { name: 'One node', raw: { values: '9', x: '9' }, why: 'The head is already the last node, so the loop does not move; equal values are separate nodes.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', '), x: S(randInt(rand, 0, 100)) };
  },
};

// ───────────────────────────── 200 Insert at position k ─────────────────────────────

interface ValsXK {
  readonly values: number[];
  readonly x: number;
  readonly k: number;
}

const kthInsBrute = arrayRoundTrip<ValsXK>({
  name: 'Copy to an array, splice x in at index k − 1, rebuild',
  idea: 'Copy the values into an array, splice x in at index k − 1 and build a whole new list from it. Correct, but every node is copied and recreated to add one node that needed only two link changes.',
  params: 'values, x, k',
  does: 'returns the list values after a node holding x is inserted so that it ends up at position k (counting from 1)',
  takes: 'values, x and k',
  edit: '  arr.splice(k - 1, 0, x);',
  editSyntax: [],
  editNotes: [
    N(10, 'Inserts x at array index k − 1, shifting later values right.', 'Position k counts from 1, so it is index k − 1 in the array.', 'splice(k - 1, 0, x) removes nothing and inserts x there; k − 1 = length appends.', 'The array makes any position easy to reach, at the price of copying everything first.', 'Inserting into the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying n values, splicing and rebuilding n + 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x, k }, t, w, arr) {
    arr.splice(k - 1, 0, x);
    t.emit('splice', 10, `Insert ${S(x)} at index ${S(k - 1)} (position ${S(k)}); arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llInsertKth: AlgorithmDef<ValsXK, Out> = {
  id: 'll-insert-kth',
  title: 'Insert at the k-th position of a linked list',
  source: credit(954, 'Insertion at the Kth position of Linked List', 200, 'insertion-at-the-kth-position-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0954'],
  optimalName: 'Walk to node k − 1 and link the new node after it',
  approaches: [kthInsBrute],
  fields: [
    emptyOkValues,
    { name: 'x', label: 'x', hint: 'The value for the new node, 0 to 100.' },
    { name: 'k', label: 'k', hint: 'The position the new node should end up at, counting the head as 1. From 1 to the number of nodes + 1.' },
  ],
  limits: '0–10 nodes, each value 0 to 100, x from 0 to 100, and k from 1 to the number of nodes + 1. (The original allows up to 1000 nodes; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    if (!values.ok) return values;
    const x = parseNumber(raw, 'x', 0, 100);
    if (!x.ok) return x;
    const k = parseNumber(raw, 'k', 1, 11);
    if (!k.ok) return k;
    if (k.input > values.input.length + 1) return err('k', `k is ${S(k.input)}, but a list of ${S(values.input.length)} node(s) only has positions 1 to ${S(values.input.length + 1)}.`);
    return { ok: true, input: { values: values.input, x: x.input, k: k.input } };
  },
  run({ values, x, k }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const id = values.length;
    t.emit('check', 6, k === 1 ? 'k is 1: the new node goes in front of the head.' : `k is ${S(k)}: the new node goes after the node at position ${S(k - 1)}.`, w.viz({ head: w.head }), [['k', k]]);
    if (k === 1) {
      const old = w.head;
      w.add(id, x, old);
      w.head = id;
      t.emit('insert', 7, `New ${w.label(id)} points at the old head, ${w.label(old)}, and becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    } else {
      let prev = w.head;
      t.emit('start', 9, `prev starts at the head, ${w.label(prev)} (position 1).`, w.viz({ prev }), [['prev', w.label(prev)]]);
      for (let s = 1; ; s++) {
        t.emit('check', 10, s < k - 1 ? `s = ${S(s)} < k − 1 = ${S(k - 1)}: prev is not yet at position ${S(k - 1)}.` : `s = ${S(s)} = k − 1: prev is at position ${S(k - 1)}, where the new node attaches.`, w.viz({ prev }), [['s', s], ['prev', w.label(prev)]]);
        if (s >= k - 1) break;
        prev = w.nextOf(prev);
        t.emit('advance', 11, `Move prev on to ${w.label(prev)} (position ${S(s + 1)}).`, w.viz({ prev }), [['prev', w.label(prev)]]);
      }
      const node = w.get(prev);
      const after = w.nextOf(prev);
      w.add(id, x, after);
      if (node !== undefined) node.next = id;
      t.emit('insert', 13, `New ${w.label(id)} points at ${w.label(after)}, and ${w.label(prev)}.next now points at it.`, w.viz({ prev, node: id }), [['prev', w.label(prev)], ['node', w.label(id)]]);
    }
    return traceRead(t, w, 15);
  },
  oracle({ values, x, k }) {
    const out: number[] = [];
    values.forEach((v, i) => {
      if (i === k - 1) out.push(x);
      out.push(v);
    });
    if (k === values.length + 1) out.push(x);
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'values, x, k',
    BUILD,
    `  if (k === 1) {
    head = { val: x, next: head };
  } else {
    let prev = head;
    for (let s = 1; s < k - 1; s++) {
      prev = prev.next;
    }
    prev.next = { val: x, next: prev.next };
  }`,
    READ,
  ),
  syntaxLines: [5, 8, 12, 14, 18, 20],
  notes: [
    fnNote('returns the list values after a node holding x is inserted at position k (counting from 1)', 'values, x and k'),
    ...buildNotes(2),
    N(6, 'Checks whether the new node must become the head.', 'Position 1 has no node before it, so head itself has to change.', 'k === 1 means the front, because positions count from 1; it also covers the empty list.', 'A dummy node before the head would remove this special case.', 'The head special case in list insertions.'),
    N(7, 'Creates the node for x in front of the old head and makes it the head.', 'At position 1 the whole old list must follow the new node.', 'The right side runs first, so next receives the old head before head changes.', 'One node and one link, exactly like inserting at the head.', 'Pushing onto the front of a list.'),
    N(9, 'Starts prev at the head, position 1.', 'Inserting at position k means changing the link of node k − 1.', 'prev will move forward until it stands at position k − 1.', 'Stopping on node k itself would be too late: its predecessor holds the link.', 'Walking to a position in a list.'),
    N(10, 'Repeats until prev stands at position k − 1.', 'Node k − 1 is the one whose next pointer must change.', 's is the position prev is on; the loop stops when s reaches k − 1.', 'Counting from 1 matches the 1-based k and avoids an off-by-one.', 'Walking a fixed number of steps through a list.'),
    N(11, 'Moves prev one node further along.', 'prev has not reached position k − 1 yet.', 'prev.next is the node right after prev.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(13, 'Puts a new node for x between prev and the node after it.', 'The new node must take position k and push the old node k one place back.', 'The new node first points at the old prev.next (null when k is the length + 1), then prev points at it.', 'Two link changes instead of rebuilding; doing them in the other order would lose the rest of the list.', 'Inserting a node in the middle of a list.'),
    ...readNotes(15),
  ],
  complexity: { time: 'O(k), at most O(n)', space: 'O(1) extra', reason: 'prev walks k − 2 steps to reach position k − 1, then one node is created and linked; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list (possibly empty), a value x and a position k counted from 1, with 1 ≤ k ≤ the number of nodes + 1. Insert a new node holding x so that it becomes the k-th node, and return the resulting list. k equal to the length + 1 appends at the end.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100), the value x (0 to 100) and the position k.',
    outputFormat: 'The values of the new list, head first; x appears at position k.',
    intuition: 'A node enters a list between two neighbours. Walk to the node that should come just before it (position k − 1), point the new node at its successor, then point that node at the new one. Position 1 has no predecessor, so it moves head instead.',
    bruteForce: 'Copy the values into an array, splice x in at index k − 1 and rebuild every node: O(n) time and O(n) extra memory.',
    optimal: 'If k is 1, head = new node(x, head). Otherwise walk prev to position k − 1 and set prev.next = new node(x, prev.next). O(k) time, O(1) extra memory.',
    edgeCases: ['An empty list: k must be 1 and the new node is the whole list.', 'k = length + 1: prev is the tail and the new node points at null.', 'k = 2: prev stays on the head and the loop never moves.', 'x = 0 is an ordinary value.'],
    mistakes: ['Setting prev.next to the new node before saving the old prev.next, which loses the rest of the list.', 'Walking prev to position k instead of k − 1, which inserts one place too late.', 'Forgetting that k = 1 has no previous node.'],
    hints: ['After the insertion, which node should point at the new node?', 'What should the new node point at?', 'In which order must the two links be set?'],
    interview: 'Confirm whether k counts from 0 or 1 and what to do when k is out of range; mention the dummy-node trick that turns k = 1 into the ordinary case.',
  },
  examples: [
    { name: 'Middle of three', raw: { values: '1, 2, 3', x: '5', k: '2' }, why: 'prev stays on the head; 5 goes between 1 and 2.' },
    { name: 'Empty list', raw: { values: '', x: '7', k: '1' }, why: 'Position 1 of an empty list: the new node is the whole list.' },
    { name: 'After the tail', raw: { values: '4, 0, 6', x: '0', k: '4' }, why: 'k is the length + 1, so prev walks to the tail and the new node points at null.' },
    { name: 'New head', raw: { values: '8, 9', x: '3', k: '1' }, why: 'k = 1 puts the new node in front of the old head.' },
  ],
  generate(rand) {
    const values = genValues(rand, 0);
    return { values: values.join(', '), x: S(randInt(rand, 0, 100)), k: S(randInt(rand, 1, values.length + 1)) };
  },
};

// ───────────────────────────── 201 Insert before the value x ─────────────────────────────

interface ValsXVal {
  readonly values: number[];
  readonly x: number;
  readonly val: number;
}

const beforeBrute = arrayRoundTrip<ValsXVal>({
  name: 'Copy to an array, splice val in before the first x, rebuild',
  idea: 'Copy the values into an array, find the first x with indexOf, splice val in at that index and rebuild the list. Correct, but it copies and recreates every node even when x is not there and nothing changes.',
  params: 'values, x, val',
  does: 'returns the list values after a node holding val is inserted just before the first node holding x',
  takes: 'values, x and val',
  edit: `  const at = arr.indexOf(x);
  if (at !== -1) {
    arr.splice(at, 0, val);
  }`,
  editSyntax: [3],
  editNotes: [
    N(10, 'Finds the index of the first value equal to x.', 'The new value must go right in front of that value.', 'indexOf scans from the front and gives -1 when x is absent.', 'Searching the list directly would avoid the copy (the optimal approach).', 'Locating an element in an array.'),
    N(11, 'Checks that x was actually found.', 'If x is not in the list, nothing is inserted at all.', 'at is -1 exactly when indexOf found no match.', 'Splicing at -1 would wrongly insert before the last element.', 'Guarding an optional insertion.'),
    N(12, 'Inserts val at index at, pushing x and the rest one place right.', 'Putting val at the index x had leaves val directly before x.', 'splice(at, 0, val) removes nothing and inserts one element.', 'The array makes the position easy to use, at the price of copying everything.', 'Inserting into the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying, searching, splicing and rebuilding are each linear in n, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x, val }, t, w, arr) {
    const at = arr.indexOf(x);
    t.emit('find', 10, at === -1 ? `${S(x)} is not in arr, so at = -1.` : `The first ${S(x)} is at index ${S(at)}.`, w.viz({ head: w.head }), [['at', at]]);
    t.emit('check', 11, at !== -1 ? 'at is a real index, so val goes in there.' : 'at is -1: x is absent and nothing is inserted.', w.viz({ head: w.head }), [['at', at]]);
    if (at !== -1) {
      arr.splice(at, 0, val);
      t.emit('splice', 12, `Insert ${S(val)} at index ${S(at)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    }
    return arr;
  },
});

export const llInsertBeforeValue: AlgorithmDef<ValsXVal, Out> = {
  id: 'll-insert-before-value',
  title: 'Insert before the value x in a linked list',
  source: credit(967, 'Insertion before the value X in Linked List', 201, 'insertion-before-the-value-x-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0967'],
  optimalName: 'Find the node before x and link the new node after it',
  approaches: [beforeBrute],
  fields: [
    { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` },
    { name: 'x', label: 'x', hint: 'The value to insert before, 0 to 100. If it appears more than once, the first one is used.' },
    { name: 'val', label: 'val', hint: 'The value for the new node, 0 to 100.' },
  ],
  limits: '1–10 nodes, each value 0 to 100, and x and val from 0 to 100. (The original allows up to 1000 nodes; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const x = parseNumber(raw, 'x', 0, 100);
    if (!x.ok) return x;
    const val = parseNumber(raw, 'val', 0, 100);
    if (!val.ok) return val;
    return { ok: true, input: { values: values.input, x: x.input, val: val.input } };
  },
  run({ values, x, val }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const id = values.length;
    const atHead = w.val(w.head) === x;
    t.emit('check', 6, atHead ? `The head holds ${S(x)}: the new node goes in front of it.` : `The head holds ${S(w.val(w.head))}, not ${S(x)}.`, w.viz({ head: w.head }), [['x', x]]);
    if (atHead) {
      const old = w.head;
      w.add(id, val, old);
      w.head = id;
      t.emit('insert', 7, `New ${w.label(id)} points at ${w.label(old)} and becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    } else {
      let prev = w.head;
      t.emit('start', 9, `prev starts at the head, ${w.label(prev)}.`, w.viz({ prev }), [['prev', w.label(prev)]]);
      for (;;) {
        const nx = w.nextOf(prev);
        const go = nx !== null && w.val(nx) !== x;
        t.emit('check', 10, nx === null ? 'prev.next is null: the end is reached without finding x.' : go ? `prev.next is ${w.label(nx)}, not ${S(x)}: keep looking.` : `prev.next is ${w.label(nx)}, which holds ${S(x)}: found it.`, w.viz({ prev, next: nx }), [['prev', w.label(prev)]]);
        if (!go) break;
        prev = nx;
        t.emit('advance', 11, `Move prev on to ${w.label(prev)}.`, w.viz({ prev }), [['prev', w.label(prev)]]);
      }
      const found = w.nextOf(prev);
      t.emit('found?', 13, found !== null ? `prev.next is ${w.label(found)}, so the new node goes between them.` : `prev.next is null: ${S(x)} is not in the list, so nothing is inserted.`, w.viz({ prev, next: found }), [['prev', w.label(prev)]]);
      if (found !== null) {
        const node = w.get(prev);
        w.add(id, val, found);
        if (node !== undefined) node.next = id;
        t.emit('insert', 14, `New ${w.label(id)} points at ${w.label(found)}, and ${w.label(prev)}.next now points at it.`, w.viz({ prev, node: id }), [['prev', w.label(prev)], ['node', w.label(id)]]);
      }
    }
    return traceRead(t, w, 17);
  },
  oracle({ values, x, val }) {
    const at = values.indexOf(x);
    return at === -1 ? values.slice() : [...values.slice(0, at), val, ...values.slice(at)];
  },
  format: fmtList,
  listing: solveFn(
    'values, x, val',
    BUILD,
    `  if (head.val === x) {
    head = { val: val, next: head };
  } else {
    let prev = head;
    while (prev.next !== null && prev.next.val !== x) {
      prev = prev.next;
    }
    if (prev.next !== null) {
      prev.next = { val: val, next: prev.next };
    }
  }`,
    READ,
  ),
  syntaxLines: [5, 8, 12, 15, 16, 20, 22],
  notes: [
    fnNote('returns the list values after a node holding val is inserted just before the first node holding x', 'values, x and val'),
    ...buildNotes(2),
    N(6, 'Checks whether the head itself holds x.', 'The head has no node before it, so the new node must become the head.', 'Compares head.val with x; the list is never empty here.', 'A dummy node before the head would remove this special case.', 'The head special case in list insertions.'),
    N(7, 'Creates the node for val in front of the old head and makes it the head.', 'val must come directly before x, and x is the first node.', 'The right side runs first, so next receives the old head before head changes.', 'One node and one link, exactly like inserting at the head.', 'Pushing onto the front of a list.'),
    N(9, 'Starts prev at the head to look one node ahead.', 'To insert before a node you must stand on the node before it.', 'prev looks at prev.next rather than at itself.', 'Walking cur onto x would leave no way back to the node before it.', 'Searching a singly linked list for an insertion point.'),
    N(10, 'Moves on while there is a next node and it does not hold x.', 'The loop stops either just before the first x or at the last node.', 'The null check comes first, so prev.next.val is never read on null.', 'Keeping a separate prev and cur pair is the other common way to write this.', 'Finding the predecessor of a matching node.'),
    N(11, 'Moves prev one node further along.', 'The node after prev did not hold x.', 'prev.next is the node right after prev.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(13, 'Checks whether the search found x before the end.', 'If x is absent, the list must stay exactly as it was.', 'A non-null prev.next is the node that holds x.', 'Without this check val would be appended at the end when x is missing.', 'Guarding an optional insertion.'),
    N(14, 'Puts a new node for val between prev and the node holding x.', 'That places val directly in front of x.', 'The new node points at the old prev.next (the x node), then prev points at the new node.', 'Two link changes instead of rebuilding the list.', 'Inserting a node in the middle of a list.'),
    ...readNotes(17),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'prev may walk the whole list to find x or prove it absent; the insertion itself is one new node and two links, with one pointer kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list and two values x and val. Insert a new node holding val directly before the first node whose value is x, and return the resulting list. If no node holds x, return the list unchanged. (TakeUForward guarantees x appears at most once; Odyssey also accepts repeats and uses the first.)',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100), the value x to find and the value val to insert (both 0 to 100).',
    outputFormat: 'The values of the resulting list, head first.',
    intuition: 'Inserting before a node means changing the link of the node in front of it. So search while looking one node ahead, stop on the predecessor of x, and slot the new node in after it. If x is the head, the new node becomes the head.',
    bruteForce: 'Copy the values into an array, splice val in at the index of the first x and rebuild every node: O(n) time and O(n) extra memory.',
    optimal: 'If head holds x, head = new node(val, head). Otherwise walk prev while prev.next exists and does not hold x; if prev.next is not null, set prev.next = new node(val, prev.next). O(n) time, O(1) extra memory.',
    edgeCases: ['x is not in the list: nothing is inserted and the list is unchanged.', 'x is at the head: the new node becomes the head.', 'x is the tail: the new node goes between the last two nodes.', 'x = 0 or val = 0 are ordinary values.'],
    mistakes: ['Walking onto the node holding x itself, with no way back to link the node before it.', 'Appending val at the end when x is not found.', 'Linking prev to the new node before the new node has saved prev.next.'],
    hints: ['To put something before a node, which node do you need to be standing on?', 'What should the list look like if x never appears?', 'Why is the head a special case?'],
    interview: 'Clarify what to do when x is absent or appears twice, and mention the dummy head node that makes inserting before the head an ordinary case.',
  },
  examples: [
    { name: 'Middle match', raw: { values: '1, 2, 3', x: '2', val: '5' }, why: 'prev stays on 1 and the new 5 goes between 1 and 2.' },
    { name: 'Not present', raw: { values: '1, 2, 3', x: '7', val: '5' }, why: 'The search reaches the end; nothing is inserted.' },
    { name: 'Head match', raw: { values: '4', x: '4', val: '0' }, why: 'The only node holds x, so the new node becomes the head; val = 0 is ordinary.' },
    { name: 'Tail match', raw: { values: '6, 0, 9', x: '9', val: '9' }, why: 'prev walks to 0; the new 9 goes in front of the old tail 9.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    const x = rand() < 0.7 ? (values[randInt(rand, 0, values.length - 1)] ?? 0) : randInt(rand, 0, 100);
    return { values: values.join(', '), x: S(x), val: S(randInt(rand, 0, 100)) };
  },
};

// ───────────────────────────── 202 Length of the list ─────────────────────────────

interface Vals {
  readonly values: number[];
}

const lengthBrute: Approach<Vals, number> = {
  key: 'brute',
  name: 'Copy every value into an array and read its length',
  idea: 'Copy the whole list into an array and ask the array how long it is. The answer is right, but the array keeps all n values only to produce one number, so it uses O(n) memory where a counter would do.',
  listing: solveFn('values', BUILD, COLLECT, '  return arr.length;'),
  syntaxLines: [5, 9, 11],
  notes: [
    fnNote('returns the number of nodes in the list'),
    ...buildNotes(2),
    ...collectNotes(6),
    N(10, 'Returns how many values were copied into the array.', 'One value was copied per node, so the array length equals the node count.', 'arr.length is kept by the array itself and costs nothing to read.', 'The copy was the expensive part; a plain counter gives the same number without it.', 'Measuring a sequence after converting it to an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying visits each of the n nodes once, and the array holds all n values even though only their count is needed.' },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const arr = traceCollect(t, w, 6);
    t.emit('return', 10, `Return arr.length, which is ${S(arr.length)}.`, w.viz({ head: w.head }), [['answer', arr.length]]);
    return arr.length;
  },
};

export const llLength: AlgorithmDef<Vals, number> = {
  id: 'll-length',
  title: 'Length of a linked list',
  source: credit(998, 'Find the length of the Linked List', 202, 'find-the-length-of-the-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t0998'],
  optimalName: 'Count the nodes in one walk',
  approaches: [lengthBrute],
  fields: [emptyOkValues],
  limits: '0–10 nodes, each value 0 to 100. (The original allows up to 100,000 nodes with values up to 10,000; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let count = 0;
    t.emit('count', 6, 'count starts at 0; no node has been seen yet.', w.viz({ head: w.head }), [['count', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}, one more node to count.` : `cur is null: the walk is over after ${S(count)} node(s).`, w.viz({ cur }), [['cur', w.label(cur)], ['count', count]]);
      if (cur === null) break;
      count++;
      t.emit('count', 8, `Count ${w.label(cur)}: count is now ${S(count)}.`, w.viz({ cur }), [['count', count]]);
    }
    t.emit('return', 10, count === 0 ? 'Return 0: the list is empty.' : `Return ${S(count)}, the number of nodes.`, w.viz({ head: w.head }), [['answer', count]]);
    return count;
  },
  oracle: ({ values }) => values.length,
  format: (n) => `${S(n)} node${n === 1 ? '' : 's'}`,
  listing: solveFn(
    'values',
    BUILD,
    `  let count = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    count++;
  }
  return count;`,
  ),
  syntaxLines: [5, 9, 11],
  notes: [
    fnNote('returns the number of nodes in the list'),
    ...buildNotes(2),
    N(6, 'Starts the node counter at zero.', 'Nothing has been counted before the walk begins, and an empty list must give 0.', 'count is a plain number that the loop increases.', 'A list keeps no length of its own, so it has to be counted.', 'Counting the items of any sequence of unknown size.'),
    N(7, 'Walks the list from the head until cur falls off the end.', 'Every node has to be visited once to be counted.', 'cur follows next pointers and the loop stops when cur becomes null.', 'Stopping at cur.next === null would miss the last node and crash on an empty list.', 'Any full traversal of a linked list.'),
    N(8, 'Adds one for the node cur is standing on.', 'Each node contributes exactly one to the length.', 'count++ increases the counter by one.', 'Nothing simpler counts the nodes one by one.', 'Counting while walking.'),
    N(10, 'Returns the number of nodes counted.', 'The walk has reached null, so every node has been counted once.', 'For an empty list the loop never ran and 0 is returned.', 'Only one number is needed, so nothing else was stored.', 'The end of a counting walk.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'The walk visits each of the n nodes once and only keeps the counter and the cur pointer.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list, which may be empty. Return how many nodes the list has.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100). Only their number matters.',
    outputFormat: 'One whole number: the count of nodes, 0 for an empty list.',
    intuition: 'A linked list has no length field; the only way to know how long it is is to walk it and count each node you stand on until the pointer becomes null.',
    bruteForce: 'Copy all values into an array and return its length: O(n) time and O(n) extra memory to produce a single number.',
    optimal: 'count = 0; walk cur from head while cur is not null, adding one per node; return count. O(n) time, O(1) extra memory.',
    edgeCases: ['An empty list: the loop never runs and the answer is 0.', 'A single node: the answer is 1.', 'Repeated values and zeros are still separate nodes and each counts.'],
    mistakes: ['Looping while cur.next !== null, which misses the last node and fails on an empty list.', 'Starting the counter at 1, which overcounts by one.', 'Moving head itself while counting and losing the list.'],
    hints: ['Does a linked list know its own size?', 'When exactly should the walk stop so that the last node is counted?'],
    interview: 'Mention that a recursive count (1 + length of the rest) works too but uses O(n) stack space, and that real list classes often store a size field updated on every insert and delete.',
  },
  examples: [
    { name: 'Five nodes', raw: { values: '3, 1, 4, 1, 5' }, why: 'An ordinary walk; the repeated 1 counts twice.' },
    { name: 'Empty list', raw: { values: '' }, why: 'Head is null, so the count stays 0.' },
    { name: 'One node', raw: { values: '0' }, why: 'The smallest non-empty list, holding the value 0.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', ') };
  },
};

// ───────────────────────────── 203 Search in the list ─────────────────────────────

interface ValsKey {
  readonly values: number[];
  readonly key: number;
}

const searchBrute: Approach<ValsKey, boolean> = {
  key: 'brute',
  name: 'Copy every value into an array, then search the array',
  idea: 'Copy the whole list into an array and ask the array whether it contains key. It answers correctly, but it always walks the entire list and keeps all n values, even when key is the very first node.',
  listing: solveFn('values, key', BUILD, COLLECT, '  return arr.includes(key);'),
  syntaxLines: [5, 9, 11],
  notes: [
    fnNote('returns whether some node of the list holds key', 'values and key'),
    ...buildNotes(2),
    ...collectNotes(6),
    N(10, 'Returns whether key appears among the copied values.', 'Every node value is in the array, so key is in the list exactly when it is in the array.', 'includes scans the array from the front and gives true or false.', 'The copy already walked the whole list, so the early stop of a direct search is lost.', 'Membership tests after converting to an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying always visits all n nodes, includes scans up to n values again, and the array holds n values.' },
  run({ values, key }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const arr = traceCollect(t, w, 6);
    const found = arr.includes(key);
    t.emit('return', 10, found ? `${S(key)} is in arr, so return true.` : `${S(key)} is not in arr, so return false.`, w.viz({ head: w.head }), [['answer', found]]);
    return found;
  },
};

export const llSearch: AlgorithmDef<ValsKey, boolean> = {
  id: 'll-search',
  title: 'Search in a linked list',
  source: credit(1039, 'Search in Linked List', 203, 'search-in-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t1039'],
  optimalName: 'Walk the list and stop at the first match',
  approaches: [searchBrute],
  fields: [
    { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` },
    { name: 'key', label: 'key', hint: 'The value to look for, 0 to 100.' },
  ],
  limits: '1–10 nodes, each value 0 to 100, and key from 0 to 100. (The original allows up to 100,000 nodes with values and key from 1 to 100,000; ten small values keep every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const key = parseNumber(raw, 'key', 0, 100);
    if (!key.ok) return key;
    return { ok: true, input: { values: values.input, key: key.input } };
  },
  run({ values, key }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 6, cur !== null ? `cur is ${w.label(cur)}, still inside the list.` : 'cur is null: every node has been checked.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const hit = w.val(cur) === key;
      t.emit('compare', 7, hit ? `${w.label(cur)} holds ${S(key)}: a match.` : `${w.label(cur)} holds ${S(w.val(cur))}, not ${S(key)}.`, w.viz({ cur }), [['cur', w.label(cur)], ['key', key]]);
      if (hit) {
        t.emit('return', 8, 'Return true without looking at the rest of the list.', w.viz({ cur }), [['answer', true]]);
        return true;
      }
    }
    t.emit('return', 11, `No node holds ${S(key)}, so return false.`, w.viz({ head: w.head }), [['answer', false]]);
    return false;
  },
  oracle: ({ values, key }) => values.some((v) => v === key),
  format: (b) => (b ? 'true' : 'false'),
  listing: solveFn(
    'values, key',
    BUILD,
    `  for (let cur = head; cur !== null; cur = cur.next) {
    if (cur.val === key) {
      return true;
    }
  }
  return false;`,
  ),
  syntaxLines: [5, 9, 10, 12],
  notes: [
    fnNote('returns whether some node of the list holds key', 'values and key'),
    ...buildNotes(2),
    N(6, 'Walks the list from the head until cur falls off the end.', 'key could be in any node, so each one may need to be checked.', 'cur follows next pointers and the loop stops when cur becomes null.', 'No index or extra array is needed; one pointer is enough.', 'Linear search over a linked list.'),
    N(7, 'Compares the current node value with key.', 'A single equal node is enough to answer true.', 'Strict equality between two whole numbers.', 'The list is not sorted, so there is no way to skip nodes.', 'Membership tests on unsorted data.'),
    N(8, 'Returns true as soon as key is found.', 'Once one match exists, the rest of the list cannot change the answer.', 'return leaves the loop and the function at once.', 'Stopping early saves the rest of the walk, which the array copy cannot do.', 'Early exit in any search.'),
    N(11, 'Returns false after the walk ends with no match.', 'Every node was compared and none held key.', 'This line is only reached when the loop ran out of nodes.', 'No flag variable is needed because a match returns immediately.', 'The not-found result of a linear search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'In the worst case (key missing or at the tail) all n nodes are compared once; only the cur pointer is kept, and a match stops the walk early.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list and a value key. Return true if some node holds key, and false otherwise.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the value key (0 to 100).',
    outputFormat: 'true if key is in the list, false if it is not.',
    intuition: 'An unsorted linked list gives no shortcuts: look at each node in turn from the head, and stop the moment one matches. Reaching the end means there is no match.',
    bruteForce: 'Copy the values into an array and call includes: always O(n) time, plus O(n) extra memory, with no early stop.',
    optimal: 'Walk cur from head; if cur.val equals key return true; after the loop return false. O(n) time in the worst case, O(1) extra memory.',
    edgeCases: ['key at the head: the answer comes after one comparison.', 'key not in the list: every node is compared and the answer is false.', 'A single node: one comparison decides it.', 'key repeated: the first match is enough.'],
    mistakes: ['Returning false inside the loop as soon as one node does not match.', 'Looping while cur.next !== null, which never compares the last node.', 'Keeping a found flag and still walking the rest of the list after a match.'],
    hints: ['Can you skip any node in an unsorted list?', 'When can you answer true without seeing the rest?', 'When can you be sure the answer is false?'],
    interview: 'Point out the early exit, the worst case O(n), and that a sorted list still cannot use binary search because there is no random access.',
  },
  examples: [
    { name: 'Found inside', raw: { values: '1, 2, 3, 4', key: '3' }, why: 'The walk stops at the third node and returns true.' },
    { name: 'Not present', raw: { values: '7, 8, 9, 10, 11', key: '5' }, why: 'Every node is compared and the answer is false.' },
    { name: 'One node, match', raw: { values: '0', key: '0' }, why: 'The smallest list; the head matches on the first comparison.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    const key = rand() < 0.5 ? (values[randInt(rand, 0, values.length - 1)] ?? 0) : randInt(rand, 0, 100);
    return { values: values.join(', '), key: S(key) };
  },
};

// ───────────────────────────── 207 Array to doubly linked list ─────────────────────────────

const dllFromBrute: Approach<Vals, Out> = {
  key: 'brute',
  name: 'Append each value by walking to the end every time',
  idea: 'Create the nodes one by one and attach each new node after the current last node, finding that node by walking from the head each time. The links come out right, but the walks add up to about n² / 2 steps.',
  listing: solveFn(
    'values',
    `  let head = null;
  for (let i = 0; i < values.length; i++) {
    const node = { val: values[i], prev: null, next: null };
    if (head === null) {
      head = node;
    } else {
      let cur = head;
      while (cur.next !== null) {
        cur = cur.next;
      }
      cur.next = node;
      node.prev = cur;
    }
  }`,
    DREAD,
  ),
  syntaxLines: [7, 11, 14, 15, 19, 23, 25],
  notes: [
    dllFnNote('builds a doubly linked list from the values and returns its values read back'),
    N(2, 'Starts the list as empty: head points at nothing yet.', 'The first value will become the head; until then there is no list.', 'null marks "no node" at both ends of a doubly linked list.', 'Only head is kept, which is why every append has to search for the end.', 'Building a linked structure from scratch.'),
    N(3, 'Visits the values from first to last.', 'Each value must end up after the ones before it, so they are appended in order.', 'i counts up from 0; an empty array skips the loop.', 'Going forwards matches the order of the array and the answer.', 'Turning an array into a linked list.'),
    N(4, 'Creates an unlinked node for values[i].', 'Its links are filled in once its place in the list is known.', 'An object literal with val, and prev and next both null.', 'A class with a constructor would work the same; a plain object is enough.', 'Creating nodes for any linked structure.'),
    N(5, 'Checks whether the list is still empty.', 'The first node has no node before it, so it becomes the head instead.', 'head === null holds only before the first node is attached.', 'A dummy head node would remove this special case.', 'The empty-list case in list insertions.'),
    N(6, 'Makes the new node the head.', 'It is the first and only node, so both its links stay null.', 'head refers to the new node from now on.', 'Nothing else exists to link, so one assignment is enough.', 'Inserting into an empty list.'),
    N(8, 'Starts at the head to look for the current last node.', 'Without a saved tail pointer, the end can only be found by walking.', 'cur begins at the first node and moves forward only.', 'Remembering the tail between iterations is exactly what the optimal approach adds.', 'Walking to the end of a list.'),
    N(9, 'Keeps going while there is a node after cur.', 'When cur.next is null, cur is the last node and the place to attach.', 'The loop checks cur.next so it stops on the last node itself.', 'This walk repeats for every value, which makes the whole build quadratic.', 'Finding the last node of a list.'),
    N(10, 'Moves cur one node further along.', 'The last node has not been reached yet.', 'cur.next is the node right after cur.', 'Nothing simpler advances along a linked list.', 'Advancing a pointer through a list.'),
    N(12, 'Links the old last node forward to the new node.', 'The new node must come after every node already in the list.', 'cur.next changes from null to the new node.', 'One assignment per direction; the next line adds the back link.', 'Appending to a linked list.'),
    N(13, 'Links the new node back to the old last node.', 'In a doubly linked list each forward link needs a matching back link.', 'node.prev is set to cur, the node it was attached after.', 'Forgetting this leaves a list that is broken when read backwards.', 'Keeping both directions of a doubly linked list consistent.'),
    ...dreadNotes(16),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) extra', reason: 'Appending the i-th value walks i − 1 links from the head, so the walks total about n² / 2 steps; only cur is kept besides the nodes themselves.' },
  run({ values }, t) {
    const w = new DWorld();
    w.head = null;
    t.emit('start', 2, `head starts as null; ${S(values.length)} value(s) will be appended.`, w.viz({ head: null }), [['head', 'null']]);
    for (let i = 0; ; i++) {
      t.emit('check', 3, i < values.length ? `i = ${S(i)}: append ${S(values[i])}.` : `i = ${S(i)}: every value has been appended.`, w.viz({ head: w.head }), [['i', i]]);
      if (i >= values.length) break;
      w.add(i, values[i] ?? 0, null, null);
      t.emit('create', 4, `New ${w.label(i)} with prev = null and next = null, not linked yet.`, w.viz({ head: w.head, node: i }), [['node', w.label(i)]]);
      const empty = w.head === null;
      t.emit('check', 5, empty ? 'head is null: this node starts the list.' : `head is ${w.label(w.head)}, so the end must be found.`, w.viz({ head: w.head, node: i }), [['head', w.label(w.head)]]);
      if (empty) {
        w.head = i;
        t.emit('head', 6, `${w.label(i)} becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
        continue;
      }
      let cur = w.head;
      t.emit('start', 8, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur, node: i }), [['cur', w.label(cur)]]);
      for (;;) {
        const nx = w.nextOf(cur);
        t.emit('check', 9, nx !== null ? `cur.next is ${w.label(nx)}, so cur is not the last node.` : `cur.next is null: ${w.label(cur)} is the last node.`, w.viz({ cur, node: i }), [['cur', w.label(cur)]]);
        if (nx === null) break;
        cur = nx;
        t.emit('advance', 10, `Move cur on to ${w.label(cur)}.`, w.viz({ cur, node: i }), [['cur', w.label(cur)]]);
      }
      const c = w.get(cur);
      if (c !== undefined) c.next = i;
      t.emit('link', 12, `${w.label(cur)}.next now points at ${w.label(i)}.`, w.viz({ cur, node: i }), [['cur.next', w.label(i)]]);
      const nd = w.get(i);
      if (nd !== undefined) nd.prev = cur;
      t.emit('link', 13, `${w.label(i)}.prev now points back at ${w.label(cur)}.`, w.viz({ cur, node: i }), [['node.prev', w.label(cur)]]);
    }
    return traceDRead(t, w, 16);
  },
};

export const dllFromArray: AlgorithmDef<Vals, Out> = {
  id: 'dll-from-array',
  title: 'Convert an array to a doubly linked list',
  source: credit(875, 'Convert Array to Doubly Linked List', 207, 'convert-array-to-dll'),
  family: 'linked-list',
  catalogueIds: ['t0875'],
  optimalName: 'Append each value after a saved tail pointer',
  approaches: [dllFromBrute],
  fields: [emptyOkValues],
  limits: '0–10 values, each 0 to 100. (The original allows up to 100 values; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new DWorld();
    w.head = null;
    let tail: number | null = null;
    t.emit('start', 2, `head starts as null; ${S(values.length)} value(s) will be linked in order.`, w.viz({ head: null }), [['head', 'null']]);
    t.emit('start', 3, 'tail starts as null too: there is no last node yet.', w.viz({ head: null, tail: null }), [['tail', 'null']]);
    for (let i = 0; ; i++) {
      t.emit('check', 4, i < values.length ? `i = ${S(i)}: link ${S(values[i])} after the tail.` : `i = ${S(i)}: every value is in the list.`, w.viz({ head: w.head, tail }), [['i', i]]);
      if (i >= values.length) break;
      w.add(i, values[i] ?? 0, tail, null);
      t.emit('create', 5, `New ${w.label(i)} with prev = ${w.label(tail)} (the current tail) and next = null.`, w.viz({ head: w.head, tail, node: i }), [['node', w.label(i)]]);
      t.emit('check', 6, tail === null ? 'tail is null: this is the first node.' : `tail is ${w.label(tail)}, which must point forward to the new node.`, w.viz({ head: w.head, tail, node: i }), [['tail', w.label(tail)]]);
      if (tail === null) {
        w.head = i;
        t.emit('head', 7, `${w.label(i)} becomes the head.`, w.viz({ head: w.head, node: i }), [['head', w.label(w.head)]]);
      } else {
        const tl = w.get(tail);
        if (tl !== undefined) tl.next = i;
        t.emit('link', 9, `${w.label(tail)}.next now points at ${w.label(i)}.`, w.viz({ head: w.head, tail, node: i }), [['tail.next', w.label(i)]]);
      }
      tail = i;
      t.emit('tail', 11, `tail moves to ${w.label(i)}, the new last node.`, w.viz({ head: w.head, tail }), [['tail', w.label(tail)]]);
    }
    return traceDRead(t, w, 13);
  },
  oracle: ({ values }) => values.slice(),
  format: fmtList,
  listing: solveFn(
    'values',
    `  let head = null;
  let tail = null;
  for (let i = 0; i < values.length; i++) {
    const node = { val: values[i], prev: tail, next: null };
    if (tail === null) {
      head = node;
    } else {
      tail.next = node;
    }
    tail = node;
  }`,
    DREAD,
  ),
  syntaxLines: [8, 10, 12, 16, 20, 22],
  notes: [
    dllFnNote('builds a doubly linked list from the values and returns its values read back'),
    N(2, 'Starts the list as empty: head points at nothing yet.', 'The first value will become the head; until then there is no list.', 'null marks "no node" at both ends of a doubly linked list.', 'Starting from null avoids a special case for every later node.', 'Building a linked structure from scratch.'),
    N(3, 'Starts a pointer to the last node, also empty for now.', 'Remembering the last node lets each new value be attached without a walk.', 'tail is updated after every append, so it always names the current end.', 'Without it every append would walk from the head (the brute force).', 'Any list that grows at its end, such as a queue.'),
    N(4, 'Visits the values from first to last.', 'Each value must end up after the ones before it.', 'i counts up from 0; an empty array skips the loop and both pointers stay null.', 'Going forwards matches the order of the array.', 'Turning an array into a linked list.'),
    N(5, 'Creates the node for values[i], already pointing back at the tail.', 'The new node goes right after the current tail, so that tail is its prev.', 'prev is tail (null for the first node) and next is null because it is the new end.', 'Setting prev at creation saves a separate assignment later.', 'Appending to a doubly linked list.'),
    N(6, 'Checks whether this is the first node.', 'The first node has no tail before it, so it becomes the head instead.', 'tail is null only before the first append.', 'Checking head === null would work equally well here.', 'The empty-list case in list insertions.'),
    N(7, 'Makes the first node the head.', 'The list starts at the first value of the array.', 'head refers to the new node from now on and never changes again.', 'Nothing else exists to link, so one assignment is enough.', 'Inserting into an empty list.'),
    N(9, 'Links the old tail forward to the new node.', 'The back link was set when the node was created; this adds the matching forward link.', 'tail.next changes from null to the new node.', 'One assignment, with no walk, because tail is already known.', 'Appending after a known last node.'),
    N(11, 'Moves tail to the new node.', 'The new node is now the last one, and the next value attaches after it.', 'A plain assignment of the pointer, not of any value.', 'Keeping tail current is what makes every append O(1).', 'Maintaining a tail pointer.'),
    ...dreadNotes(13),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Each value is attached in O(1) using the saved tail, so building all n nodes is linear; besides the nodes themselves only head and tail are kept.' },
  teaching: {
    statement: 'You are given an array of values, possibly empty. Build a doubly linked list holding them in the same order, where each node knows both the node after it and the node before it, and return its head. Odyssey reports the list by its values.',
    inputFormat: 'The values in order (0 to 10 of them, each 0 to 100).',
    outputFormat: 'The values of the built list, head first, read back along the prev links to prove both directions are right; an empty list for no values.',
    intuition: 'Append the values one by one. A new node belongs after the current last node, so keep a pointer to that last node: link it forward to the new node, link the new node back to it, and move the pointer on.',
    bruteForce: 'Keep only the head and, for each value, walk from the head to the last node before attaching: correct links, but O(n²) time.',
    optimal: 'Keep head and tail. For each value create node(prev = tail), then set tail.next = node (or head = node for the first) and tail = node. O(n) time, O(1) extra memory.',
    edgeCases: ['An empty array: head stays null and the answer is empty.', 'A single value: that node is head and tail, with both links null.', 'Repeated values and zeros become separate nodes.'],
    mistakes: ['Setting next links but forgetting prev links, so the list breaks when read backwards.', 'Not moving tail after an append, so every node attaches to the first one.', 'Giving the first node a prev other than null.'],
    hints: ['Which node does each new value attach to?', 'How can you reach that node without walking from the head every time?', 'Which two links does every append need?'],
    interview: 'State the invariant (tail is always the last node, and every a.next = b has b.prev = a), mention the dummy-head variant, and point out that reading backwards is a cheap way to test the prev links.',
  },
  examples: [
    { name: 'Four values', raw: { values: '2, 4, 6, 8' }, why: 'Each value attaches after the saved tail; reading back along prev gives the same order.' },
    { name: 'Empty array', raw: { values: '' }, why: 'Nothing is built; head stays null and the answer is empty.' },
    { name: 'One value', raw: { values: '0' }, why: 'The single node is head and tail, with both links null.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', ') };
  },
};

// ───────────────────────────── 208 Delete the tail of a doubly linked list ─────────────────────────────

const valuesAtLeast1 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` };
const DLL_LIMITS = '1–10 nodes, each value 0 to 100. (The original allows up to 100 nodes; ten keeps every step visible.)';

const dllTailBrute = dllRoundTrip<Vals>({
  name: 'Copy to an array, drop the last, rebuild',
  idea: 'Copy every value into an array, pop the last one and build a brand-new doubly linked list from the rest. Correct, but it allocates an array and n − 1 new nodes, each with two links, where two pointer changes would do.',
  params: 'values',
  does: 'returns the values of the doubly linked list after its last node is removed',
  edit: '  arr.pop();',
  editSyntax: [],
  editNotes: [
    N(14, 'Removes the last value from the array.', 'The last value belongs to the tail, which is the node to delete.', 'pop() takes away the final element without moving the others.', 'The array makes the end easy to reach, at the price of copying everything first.', 'Dropping the top of an array-based stack.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values and rebuilding n − 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const gone = arr.pop();
    t.emit('pop', 14, `Drop ${S(gone)} from the end; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllDeleteTail: AlgorithmDef<Vals, Out> = {
  id: 'dll-delete-tail',
  title: 'Delete the tail of a doubly linked list',
  source: credit(892, 'Delete Tail of Doubly Linked List', 208, 'delete-tail-of-dll'),
  family: 'linked-list',
  catalogueIds: ['t0892'],
  optimalName: 'Walk to the tail and unlink it from its prev',
  approaches: [dllTailBrute],
  fields: [valuesAtLeast1],
  limits: DLL_LIMITS,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const single = w.nextOf(w.head) === null;
    t.emit('check', 10, single ? `${w.label(w.head)} has no next node: it is both head and tail.` : `${w.label(w.head)} has a next node, so the tail is further along.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    if (single) {
      const old = w.head;
      w.head = null;
      t.emit('empty', 11, 'head becomes null: deleting the only node leaves an empty list.', w.viz({ head: null, old }), [['head', 'null']]);
    } else {
      let tail = w.head;
      t.emit('start', 13, `tail starts at the head, ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
      for (;;) {
        const nx = w.nextOf(tail);
        t.emit('check', 14, nx !== null ? `tail.next is ${w.label(nx)}, so this is not the last node yet.` : `tail.next is null: ${w.label(tail)} is the last node.`, w.viz({ tail }), [['tail', w.label(tail)]]);
        if (nx === null) break;
        tail = nx;
        t.emit('advance', 15, `Move tail on to ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
      }
      const before = w.prevOf(tail);
      const b = w.get(before);
      if (b !== undefined) b.next = null;
      t.emit('cut', 17, `tail.prev is ${w.label(before)}; its next becomes null, so it is the new last node.`, w.viz({ prev: before, old: tail }), [['tail.prev.next', 'null']]);
      const tn = w.get(tail);
      if (tn !== undefined) tn.prev = null;
      t.emit('cut', 18, `${w.label(tail)}.prev becomes null too: the old tail is fully detached.`, w.viz({ prev: before, old: tail }), [['tail.prev', 'null']]);
    }
    return traceDRead(t, w, 20);
  },
  oracle: ({ values }) => values.slice(0, values.length - 1),
  format: fmtList,
  listing: solveFn(
    'values',
    DBUILD,
    `  if (head.next === null) {
    head = null;
  } else {
    let tail = head;
    while (tail.next !== null) {
      tail = tail.next;
    }
    tail.prev.next = null;
    tail.prev = null;
  }`,
    DREAD,
  ),
  syntaxLines: [7, 9, 12, 16, 19, 23, 27, 29],
  notes: [
    dllFnNote('returns the values of the doubly linked list after its last node is removed'),
    ...dbuildNotes(2),
    N(10, 'Checks whether the head is also the only node.', 'With one node there is no node before the tail whose link could be cut.', 'head.next === null means nothing follows the head.', 'Handling this first keeps the code below from reading prev of a missing node.', 'The one-node special case in most list deletions.'),
    N(11, 'Empties the list by setting head to null.', 'Deleting the only node leaves no nodes at all.', 'With head null, both reading walks find nothing.', 'There is no node before the tail to edit, so head itself must change.', 'Clearing a linked list.'),
    N(13, 'Starts a pointer at the head to find the last node.', 'Only the head is given, so the tail has to be reached by walking.', 'tail begins at the first node and moves forward only.', 'A list class that stores its tail would skip this walk entirely.', 'Walking to the end of a list.'),
    N(14, 'Keeps going while there is a node after tail.', 'When tail.next is null, tail is the last node, the one to delete.', 'Unlike a singly linked list, the walk can stop on the tail itself.', 'Stopping one node early is unnecessary because tail.prev reaches back.', 'Finding the last node of a list.'),
    N(15, 'Moves tail one node further along.', 'The last node has not been reached yet.', 'tail.next is the node right after it.', 'Nothing simpler advances along a linked list.', 'Advancing a pointer through a list.'),
    N(17, 'Makes the node before the tail end the list.', 'Its forward link pointed at the tail; cutting it removes the tail from the forward chain.', 'tail.prev reaches the node before the tail in one step, then its next becomes null.', 'This back link is what saves the "stop one early" trick a singly linked list needs.', 'Deleting the last node of a doubly linked list.'),
    N(18, 'Clears the old tail back link.', 'The removed node should not keep pointing into the list.', 'Setting prev to null fully detaches it.', 'Not strictly needed for the answer, but it avoids a dangling reference to the list.', 'Cleaning up a removed node.'),
    ...dreadNotes(20),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Only the head is given, so reaching the tail walks all n nodes; the unlink itself is two assignments and only one pointer is kept.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list. Remove its last node and return the head of the remaining list. If the list had only one node, the result is empty.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100. The listing builds the doubly linked list from them.',
    outputFormat: 'The values of the remaining list, head first (read back along the prev links); an empty list if nothing remains.',
    intuition: 'Walk to the last node. Because it knows its own prev, you can reach the node before it directly, make that node the end by setting its next to null, and detach the old tail.',
    bruteForce: 'Copy the values into an array, pop the last one and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'If head.next is null, return an empty list. Otherwise walk tail to the last node, set tail.prev.next = null and tail.prev = null. O(n) time to find the tail, O(1) to delete it, O(1) extra memory.',
    edgeCases: ['A single node: there is no node before it, so head becomes null.', 'Two nodes: the head becomes the only node and its next becomes null.', 'Repeated values: only the last node goes, whatever its value.'],
    mistakes: ['Forgetting the one-node case and reading prev of the head, which is null.', 'Setting only tail.prev = null and leaving the previous node still pointing at the removed tail.', 'Treating it like a singly linked list and stopping one node early, which is not needed here.'],
    hints: ['Once you stand on the tail, how do you reach the node before it?', 'Which single link makes a node the end of the list?', 'What changes when the list has only one node?'],
    interview: 'Point out that with a stored tail pointer this deletion is O(1), which is why deques use doubly linked lists, and handle the one-node list first.',
  },
  examples: [
    { name: 'Four nodes', raw: { values: '5, 10, 15, 20' }, why: 'tail walks to 20; 15 becomes the new end and reading back along prev starts there.' },
    { name: 'One node', raw: { values: '0' }, why: 'Head and tail are the same node, so the list becomes empty.' },
    { name: 'Two nodes', raw: { values: '7, 7' }, why: 'The head becomes the only node; only the last of the equal values goes.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 209 Delete the k-th node of a doubly linked list ─────────────────────────────

interface ValsK {
  readonly values: number[];
  readonly k: number;
}

const dllKthBrute = dllRoundTrip<ValsK>({
  name: 'Copy to an array, splice out index k − 1, rebuild',
  idea: 'Copy the values into an array, remove the element at index k − 1 and build a new doubly linked list from the rest. Correct, but it copies and rebuilds every node with two links each, where two pointer changes would do.',
  params: 'values, k',
  does: 'returns the values of the doubly linked list after its k-th node (counting from 1) is removed',
  takes: 'values and k',
  edit: '  arr.splice(k - 1, 1);',
  editSyntax: [],
  editNotes: [
    N(14, 'Removes the k-th value, which sits at array index k − 1.', 'Positions are counted from 1, but array indices start at 0.', 'splice(k - 1, 1) deletes one element there and shifts the later ones left.', 'The array makes any position easy to reach, at the price of copying everything first.', 'Removing an element from the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying n values, splicing and rebuilding n − 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ k }, t, w, arr) {
    const [gone] = arr.splice(k - 1, 1);
    t.emit('splice', 14, `Remove ${S(gone)} at index ${S(k - 1)} (position ${S(k)}); arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllDeleteKth: AlgorithmDef<ValsK, Out> = {
  id: 'dll-delete-kth',
  title: 'Delete the k-th node of a doubly linked list',
  source: credit(888, 'Delete Kth Element of Doubly Linked List', 209, 'delete-kth-element-of-dll'),
  family: 'linked-list',
  catalogueIds: ['t0888'],
  optimalName: 'Walk to node k and join its two neighbours',
  approaches: [dllKthBrute],
  fields: [valuesAtLeast1, { name: 'k', label: 'k', hint: 'The position to delete, counting the head as 1. From 1 to the number of nodes.' }],
  limits: `${DLL_LIMITS} k from 1 to the number of nodes.`,
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const k = parseNumber(raw, 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > values.input.length) return err('k', `k is ${S(k.input)}, but the list has only ${S(values.input.length)} node(s).`);
    return { ok: true, input: { values: values.input, k: k.input } };
  },
  run({ values, k }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    let cur = w.head;
    t.emit('start', 10, `cur starts at the head, ${w.label(cur)} (position 1).`, w.viz({ cur }), [['cur', w.label(cur)]]);
    for (let s = 1; ; s++) {
      t.emit('check', 11, s < k ? `s = ${S(s)} < k = ${S(k)}: cur is not yet at position ${S(k)}.` : `s = ${S(s)} = k: cur is the node to delete.`, w.viz({ cur }), [['s', s], ['cur', w.label(cur)]]);
      if (s >= k) break;
      cur = w.nextOf(cur);
      t.emit('advance', 12, `Move cur on to ${w.label(cur)} (position ${S(s + 1)}).`, w.viz({ cur }), [['cur', w.label(cur)]]);
    }
    const before = w.prevOf(cur);
    const after = w.nextOf(cur);
    t.emit('check', 14, before !== null ? `cur.prev is ${w.label(before)}, so that node must skip forward over cur.` : 'cur.prev is null: cur is the head, so head must move instead.', w.viz({ cur, prev: before, next: after }), [['cur.prev', w.label(before)]]);
    if (before !== null) {
      const b = w.get(before);
      if (b !== undefined) b.next = after;
      t.emit('skip', 15, `${w.label(before)}.next now points at ${w.label(after)}, skipping cur.`, w.viz({ cur, prev: before, next: after }), [['cur.prev.next', w.label(after)]]);
    } else {
      w.head = after;
      t.emit('head', 17, `head moves to ${w.label(after)}.`, w.viz({ head: w.head, old: cur }), [['head', w.label(w.head)]]);
    }
    t.emit('check', 19, after !== null ? `cur.next is ${w.label(after)}, whose prev must skip back over cur.` : 'cur.next is null: cur was the tail, so no back link needs fixing.', w.viz({ cur, prev: before, next: after }), [['cur.next', w.label(after)]]);
    if (after !== null) {
      const a = w.get(after);
      if (a !== undefined) a.prev = before;
      t.emit('skip', 20, `${w.label(after)}.prev now points at ${w.label(before)}; cur is out of both chains.`, w.viz({ old: cur, prev: before, next: after }), [['cur.next.prev', w.label(before)]]);
    }
    return traceDRead(t, w, 22);
  },
  oracle: ({ values, k }) => values.filter((_, i) => i !== k - 1),
  format: fmtList,
  listing: solveFn(
    'values, k',
    DBUILD,
    `  let cur = head;
  for (let s = 1; s < k; s++) {
    cur = cur.next;
  }
  if (cur.prev !== null) {
    cur.prev.next = cur.next;
  } else {
    head = cur.next;
  }
  if (cur.next !== null) {
    cur.next.prev = cur.prev;
  }`,
    DREAD,
  ),
  syntaxLines: [7, 9, 13, 16, 18, 21, 25, 29, 31],
  notes: [
    dllFnNote('returns the values of the doubly linked list after its k-th node (counting from 1) is removed', 'values and k'),
    ...dbuildNotes(2),
    N(10, 'Starts cur at the head, position 1.', 'In a doubly linked list the node to delete can fix its own neighbours, so cur walks onto node k itself.', 'cur will move forward until it stands at position k.', 'A singly linked list would have to stop one node early instead.', 'Walking to a position in a list.'),
    N(11, 'Repeats until cur stands at position k.', 'Node k is the one to remove.', 's is the position cur is on; the loop stops when s reaches k.', 'Counting from 1 matches the 1-based k and avoids an off-by-one.', 'Walking a fixed number of steps through a list.'),
    N(12, 'Moves cur one node further along.', 'cur has not reached position k yet.', 'cur.next is the node right after cur.', 'Nothing simpler advances along a linked list.', 'Advancing a pointer through a list.'),
    N(14, 'Checks whether some node stands before cur.', 'That node forward link must jump over cur; if there is none, cur is the head.', 'cur.prev is null exactly for the first node.', 'Testing k === 1 would be equivalent; the link test reads naturally here.', 'The head special case in doubly linked deletions.'),
    N(15, 'Makes the node before cur point forward past it.', 'Once nothing points forward at cur, it is out of the forward chain.', 'cur.next is the node after cur, or null when cur is the tail.', 'One assignment, with cur.prev reached directly instead of by a second walk.', 'Removing a node from the middle of a doubly linked list.'),
    N(17, 'Moves head past cur.', 'Deleting the first node means the second becomes the head.', 'cur.next is the second node, or null when cur was the only node.', 'The head has no prev to edit, so head itself must change.', 'Deleting the first node of a list.'),
    N(19, 'Checks whether some node stands after cur.', 'That node back link must jump over cur; if there is none, cur is the tail.', 'cur.next is null exactly for the last node.', 'Skipping the check would read prev of null when deleting the tail.', 'The tail special case in doubly linked deletions.'),
    N(20, 'Makes the node after cur point back past it.', 'Its prev pointed at cur; now it must point at cur.prev, or null if cur was the head.', 'cur.prev is the node before cur, or null.', 'Forgetting this leaves a list that is right forwards but wrong backwards.', 'Keeping both directions of a doubly linked list consistent.'),
    ...dreadNotes(22),
  ],
  complexity: { time: 'O(k), at most O(n)', space: 'O(1) extra', reason: 'cur walks k − 1 steps to reach node k, then at most two links change; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list and a position k, counted from 1 at the head, with 1 ≤ k ≤ the number of nodes. Remove the node at position k and return the head of the remaining list.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the position k.',
    outputFormat: 'The values of the remaining list, head first (read back along the prev links); an empty list if nothing remains.',
    intuition: 'Stand on the node to delete. It knows both neighbours, so make the one before it point forward past it and the one after it point back past it. If there is no node before it, it is the head, so move head; if there is no node after it, there is no back link to fix.',
    bruteForce: 'Copy the values into an array, splice out index k − 1 and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Walk cur to node k. If cur.prev exists set cur.prev.next = cur.next, else head = cur.next. If cur.next exists set cur.next.prev = cur.prev. O(k) time, O(1) extra memory.',
    edgeCases: ['k = 1 on a one-node list: head becomes null and the answer is empty.', 'k = 1 on a longer list: the new head must get prev = null.', 'k equal to the length removes the tail, with no back link to fix.', 'Repeated values: only the node at position k goes.'],
    mistakes: ['Fixing only the next link, so reading backwards still visits the deleted node.', 'Forgetting to move head when k = 1.', 'Reading cur.next.prev when cur is the tail and cur.next is null.'],
    hints: ['Which two links point at the node you want to delete?', 'What is different when the node has no previous node? No next node?', 'Do you need to stop one node early, as in a singly linked list?'],
    interview: 'Mention that a doubly linked node can unlink itself in O(1) once found, which is why LRU caches pair a hash map with a doubly linked list; handle the head and tail cases explicitly.',
  },
  examples: [
    { name: 'Second of four', raw: { values: '2, 5, 7, 9', k: '2' }, why: 'cur stops on 5; 2 and 7 are joined in both directions.' },
    { name: 'Head of three', raw: { values: '2, 5, 7', k: '1' }, why: 'head moves to 5, and 5 must lose its back link to 2.' },
    { name: 'Only node', raw: { values: '0', k: '1' }, why: 'The only node goes; it has neither neighbour, so the list becomes empty.' },
    { name: 'The tail', raw: { values: '4, 4, 1', k: '3' }, why: 'k is the length, so there is no next node to fix; both 4s stay.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    return { values: values.join(', '), k: S(randInt(rand, 1, values.length)) };
  },
};
