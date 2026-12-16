import type { AlgorithmDef, Approach } from '../../types.js';
import {
  BUILD,
  N,
  READ,
  World,
  arrayRoundTrip,
  buildNotes,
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
  traceRead,
  VALUES_HINT,
} from './kit.js';

/**
 * Odyssey Sheet linked-list basics, part 1 (positions 191 and 194–198): walking a list, deleting
 * its head, its tail, its k-th node or the node holding x, and inserting a new head. Every
 * listing builds real nodes from the input array, works on them, and returns the final values as
 * an array (see ./kit.ts for the shared convention). The brute forces copy the list into an array,
 * edit the array and rebuild the list; the optimal ones move pointers in place.
 */

const S = String;

interface Vals {
  readonly values: number[];
}
interface ValsX {
  readonly values: number[];
  readonly x: number;
}
interface ValsK {
  readonly values: number[];
  readonly k: number;
}
type Out = number[];

// ───────────────────────────── 191 Traversal ─────────────────────────────

const travBrute: Approach<Vals, Out> = {
  key: 'brute',
  name: 'Walk from the head again for every index',
  idea: 'Treat the list like an array: count the nodes, then for each index k start at the head and step k times to reach node k. Correct, but every value costs a fresh walk, so the work grows like n².',
  listing: solveFn(
    'values',
    BUILD,
    `  let n = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    n++;
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    let cur = head;
    for (let s = 0; s < k; s++) {
      cur = cur.next;
    }
    out.push(cur.val);
  }
  return out;`,
  ),
  syntaxLines: [5, 9, 15, 17, 19],
  notes: [
    fnNote('returns the list values from head to tail'),
    ...buildNotes(2),
    N(6, 'Starts a counter for the number of nodes in the list.', 'The index loop below needs to know how many indices exist.', 'n begins at 0 and goes up by one per node visited.', 'A list has no length property, so counting means walking it once.', 'Finding the length of a linked list.'),
    N(7, 'Walks the whole list once just to count its nodes.', 'Until the end is reached there is no way to know the length.', 'cur follows next pointers until it becomes null.', 'The optimal approach records values during this same walk and needs nothing else.', 'Any full pass over a linked list.'),
    N(8, 'Counts the node that cur is standing on.', 'Each node adds exactly one to the length.', 'n++ increases the counter by one.', 'Nothing simpler counts the nodes one by one.', 'Measuring a sequence of unknown length.'),
    N(10, 'Starts the output array of values.', 'The values are reported head first.', 'An empty array literal; it stays empty for an empty list.', 'Returning plain values keeps the answer easy to compare.', 'Collecting results in order.'),
    N(11, 'Visits the indices 0 to n − 1 in order.', 'Each index is one position of the list to report.', 'k is the index whose value is wanted next.', 'Indexing is natural for arrays but costly for lists, which is the lesson here.', 'Array-style loops applied to linked data.'),
    N(12, 'Starts a fresh walk at the head for index k.', 'A singly linked list can only be entered from its head.', 'cur is set back to the first node every time.', 'Remembering the previous position would avoid the restart (the optimal approach).', 'Random access on a linked list.'),
    N(13, 'Steps forward k times to reach position k.', 'There is no way to jump straight to a node by its index.', 's counts the steps taken; k steps lead to node k.', 'This inner walk is what makes the approach quadratic.', 'Reaching the k-th node of a list.'),
    N(14, 'Moves cur one node further along the list.', 'Each step brings cur one position closer to index k.', 'cur.next is the node right after cur.', 'Nothing simpler moves along a singly linked list.', 'Advancing a pointer through a list.'),
    N(16, 'Records the value found at position k.', 'That is the value the output needs at index k.', 'push appends, so out stays in list order.', 'Nothing simpler stores one value per index.', 'Collecting results in order.'),
    N(18, 'Returns the values in list order.', 'Every index from 0 to n − 1 has been visited once.', 'An empty list returns an empty array because n was 0.', 'Nothing else needs computing after the loop.', 'The end of a traversal.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) extra', reason: 'Reaching index k costs k steps, and k runs from 0 to n − 1, so about n² / 2 steps in total; besides the output only a few counters are kept.' },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let n = 0;
    t.emit('count', 6, 'n starts at 0; the list is walked once to count its nodes.', w.viz({ head: w.head }), [['n', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}, one more node to count.` : `cur is null: the list has ${S(n)} node(s).`, w.viz({ cur }), [['cur', w.label(cur)], ['n', n]]);
      if (cur === null) break;
      n++;
      t.emit('count', 8, `Count it: n is now ${S(n)}.`, w.viz({ cur }), [['n', n]]);
    }
    const out: number[] = [];
    t.emit('output', 10, 'out starts empty; each index will be fetched by its own walk.', w.viz({ head: w.head }), [['out', []]]);
    for (let k = 0; ; k++) {
      t.emit('index', 11, k < n ? `k = ${S(k)}: fetch the value at index ${S(k)}.` : `k = ${S(k)} reaches n = ${S(n)}: every index is done.`, w.viz({ head: w.head }), [['k', k]]);
      if (k >= n) break;
      let cur = w.head;
      t.emit('restart', 12, `Start again at the head, ${w.label(cur)}.`, w.viz({ cur }), [['k', k], ['cur', w.label(cur)]]);
      for (let s = 0; ; s++) {
        t.emit('step?', 13, s < k ? `s = ${S(s)} < k = ${S(k)}: one more step is needed.` : `s = ${S(s)} equals k: cur is at index ${S(k)}.`, w.viz({ cur }), [['s', s]]);
        if (s >= k) break;
        cur = w.nextOf(cur);
        t.emit('step', 14, `Step forward to ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      }
      out.push(w.val(cur));
      t.emit('read', 16, `Index ${S(k)} holds ${S(w.val(cur))}; out is now [${out.join(', ')}].`, w.viz({ cur }), [['out', [...out]]]);
    }
    t.emit('return', 18, out.length === 0 ? 'Return [] — the list is empty.' : `Return [${out.join(', ')}] after ${S(n)} separate walks.`, w.viz({ head: w.head }), [['answer', [...out]]]);
    return out;
  },
};

export const llTraversal: AlgorithmDef<Vals, Out> = {
  id: 'll-traversal',
  title: 'Traversal in a linked list',
  source: credit(1014, 'Traversal in Linked List', 191, 'traversal-in-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t1014'],
  optimalName: 'One walk with a moving pointer',
  approaches: [travBrute],
  fields: [{ name: 'values', label: 'List values', hint: `${VALUES_HINT} Leave empty for an empty list.` }],
  limits: '0–10 nodes, each value 0 to 100. (The original allows up to 100,000 nodes with values up to 10,000; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    return traceRead(t, w, 6);
  },
  oracle: ({ values }) => values.slice(),
  format: fmtList,
  listing: solveFn('values', BUILD, READ),
  syntaxLines: [5, 9, 11],
  notes: [fnNote('returns the list values from head to tail'), ...buildNotes(2), ...readNotes(6)],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'The walk visits each of the n nodes exactly once and does constant work there; apart from the output array only the cur pointer is kept.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list. Visit the nodes in order from the head to the end and return their values as a list. An empty list gives an empty result.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100). The listing turns them into linked nodes first.',
    outputFormat: 'The values in the order the nodes are linked, head first; an empty list for no nodes.',
    intuition: 'A linked list can only be entered at the head, and each node knows only the node after it. So keep one pointer, record where it stands, and move it along next until it falls off the end.',
    bruteForce: 'Count the nodes, then fetch index 0, 1, 2… by starting at the head each time and stepping forward k times. Each fetch repeats the walk, so the total is O(n²).',
    optimal: 'A single pointer cur starts at the head; record cur.val and move to cur.next until cur is null. O(n) time and O(1) extra memory.',
    edgeCases: ['An empty list: the loop never runs and the answer is empty.', 'A single node: one value is recorded, then cur becomes null.', 'Values of 0 and repeated values are ordinary nodes and are all reported.'],
    mistakes: ['Stopping when cur.next is null, which skips the last node.', 'Moving head itself instead of a separate pointer, losing the start of the list.', 'Reading cur.val after cur has become null, which crashes on the last step.'],
    hints: ['Where is the only place you can enter a singly linked list?', 'What value does the pointer hold once it has passed the last node?', 'Could you fetch every value without ever going back to the head?'],
    interview: 'State the loop condition clearly (cur !== null, not cur.next !== null) and mention that the walk is O(n) time and O(1) extra space; this loop is the skeleton of almost every list problem.',
  },
  examples: [
    { name: 'Five nodes', raw: { values: '4, 8, 15, 16, 23' }, why: 'The ordinary case: one step per node, then null ends the walk.' },
    { name: 'One node', raw: { values: '0' }, why: 'The smallest non-empty list, holding the value 0.' },
    { name: 'Empty list', raw: { values: '' }, why: 'Head is null, so nothing is visited and the answer is empty.' },
    { name: 'Repeated values', raw: { values: '7, 7, 3' }, why: 'Equal values are separate nodes; both 7s are reported.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', ') };
  },
};

// ───────────────────────────── 194 Delete the head ─────────────────────────────

const valuesField1 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` };
const LIMITS1 = '1–10 nodes, each value 0 to 100. (The original allows up to 1000 nodes; ten keeps every step visible.)';

const headBrute = arrayRoundTrip<Vals>({
  name: 'Copy to an array, drop the first, rebuild',
  idea: 'Copy every value into an array, remove the first element, and build a brand-new list from what is left. Correct, but it touches all n nodes and allocates n − 1 new ones to undo a single link.',
  params: 'values',
  does: 'returns the list values after its first node is removed',
  edit: '  arr.shift();',
  editSyntax: [],
  editNotes: [
    N(10, 'Removes the first value from the array.', 'The first value belongs to the head, which is the node to delete.', 'shift() takes element 0 away and moves every later element one place left.', 'shift itself is O(n); the pointer version simply moves head instead.', 'Dropping the front of an array-based queue.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, shifting the array and rebuilding n − 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const gone = arr.shift();
    t.emit('shift', 10, `Drop ${S(gone)} from the front; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llDeleteHead: AlgorithmDef<Vals, Out> = {
  id: 'll-delete-head',
  title: 'Delete the head of a linked list',
  source: credit(901, 'Deletion of the head of LL', 194, 'deletion-of-the-head-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0901'],
  optimalName: 'Move head to the second node',
  approaches: [headBrute],
  fields: [valuesField1],
  limits: LIMITS1,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const old = w.head;
    w.head = w.nextOf(old);
    t.emit('unlink', 6, `head moves past ${w.label(old)} to ${w.label(w.head)}; the old head is no longer part of the list.`, w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 7);
  },
  oracle: ({ values }) => values.filter((_, i) => i > 0),
  format: fmtList,
  listing: solveFn('values', BUILD, '  head = head.next;', READ),
  syntaxLines: [5, 10, 12],
  notes: [
    fnNote('returns the list values after its first node is removed'),
    ...buildNotes(2),
    N(6, 'Makes the second node the new head.', 'The list is reached only through head, so skipping the first node removes it from the list.', 'head.next is the second node, or null when the list had one node.', 'No other node changes; copying or rebuilding the rest would be wasted work.', 'Popping from a stack or queue built on a linked list.'),
    ...readNotes(7),
  ],
  complexity: { time: 'O(1) to delete (O(n) overall with building and reading)', space: 'O(1) extra', reason: 'The deletion is one pointer assignment whatever the length; only building the list from the input and reading the answer back walk all n nodes.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list. Remove the first node and return the list that remains. If the list had only one node, the result is empty.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The values of the remaining list, head first; an empty list if nothing remains.',
    intuition: 'The list begins wherever head points. Point head at the second node and the first one is no longer reachable, which is exactly what removing it means.',
    bruteForce: 'Copy all values into an array, drop element 0 and build a new list from the rest: O(n) time and O(n) memory for a change that touches one link.',
    optimal: 'head = head.next. One assignment, O(1) time and O(1) memory; in languages without a garbage collector the old head is also freed.',
    edgeCases: ['A single node: head becomes null and the answer is empty.', 'Repeated values: only the first node goes, even if the second holds the same value.', 'A head value of 0 is deleted like any other value.'],
    mistakes: ['Returning the old head instead of the new one.', 'Freeing the old head (in C or C++) before reading its next pointer.', 'Walking the whole list when one assignment is enough.'],
    hints: ['Which pointer decides where a linked list begins?', 'What does the list look like if you start reading from the second node?'],
    interview: 'Say it is O(1) and mention memory: in C/C++ keep a temporary to the old head and free it after moving head. Ask what to return for an empty list even though this version guarantees one node.',
  },
  examples: [
    { name: 'Four nodes', raw: { values: '5, 1, 9, 2' }, why: 'The ordinary case: 5 goes and 1 becomes the head.' },
    { name: 'One node', raw: { values: '42' }, why: 'The only node is removed, so the answer is an empty list.' },
    { name: 'Repeated head value', raw: { values: '0, 0, 3' }, why: 'Only the first of the equal values is removed.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 195 Delete the tail ─────────────────────────────

const tailBrute = arrayRoundTrip<Vals>({
  name: 'Copy to an array, drop the last, rebuild',
  idea: 'Copy every value into an array, pop the last one, and build a brand-new list from the rest. Correct and also O(n) time, but it allocates an array and n − 1 new nodes where one link change would do.',
  params: 'values',
  does: 'returns the list values after its last node is removed',
  edit: '  arr.pop();',
  editSyntax: [],
  editNotes: [
    N(10, 'Removes the last value from the array.', 'The last value belongs to the tail, which is the node to delete.', 'pop() takes away the final element without moving the others.', 'The array makes the end easy to reach, at the price of copying everything first.', 'Dropping the top of an array-based stack.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values and rebuilding n − 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const gone = arr.pop();
    t.emit('pop', 10, `Drop ${S(gone)} from the end; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llDeleteTail: AlgorithmDef<Vals, Out> = {
  id: 'll-delete-tail',
  title: 'Delete the tail of a linked list',
  source: credit(914, 'Deletion of the tail of Linked List', 195, 'deletion-of-the-tail-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0914'],
  optimalName: 'Stop at the second-to-last node and cut its link',
  approaches: [tailBrute],
  fields: [valuesField1],
  limits: LIMITS1,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const single = w.nextOf(w.head) === null;
    t.emit('check', 6, single ? `${w.label(w.head)} has no next node: it is both head and tail.` : `${w.label(w.head)} has a next node, so the tail is further along.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    if (single) {
      const old = w.head;
      w.head = null;
      t.emit('empty', 7, 'head becomes null: deleting the only node leaves an empty list.', w.viz({ head: null, old }), [['head', 'null']]);
    } else {
      let cur = w.head;
      t.emit('start', 9, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      for (;;) {
        const after = w.nextOf(w.nextOf(cur));
        t.emit('check', 10, after !== null ? `Two nodes ahead of cur is ${w.label(after)}, so cur is not yet second-to-last.` : `cur.next is ${w.label(w.nextOf(cur))}, whose next is null: cur is second-to-last.`, w.viz({ cur, tail: after === null ? w.nextOf(cur) : null }), [['cur', w.label(cur)]]);
        if (after === null) break;
        cur = w.nextOf(cur);
        t.emit('advance', 11, `Move cur on to ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      }
      const node = w.get(cur);
      const tail = w.nextOf(cur);
      if (node !== undefined) node.next = null;
      t.emit('cut', 13, `Set ${w.label(cur)}.next to null; ${w.label(tail)} is cut off and ${w.label(cur)} is the new tail.`, w.viz({ cur, old: tail }), [['cur', w.label(cur)]]);
    }
    return traceRead(t, w, 15);
  },
  oracle: ({ values }) => values.slice(0, values.length - 1),
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  if (head.next === null) {
    head = null;
  } else {
    let cur = head;
    while (cur.next.next !== null) {
      cur = cur.next;
    }
    cur.next = null;
  }`,
    READ,
  ),
  syntaxLines: [5, 8, 12, 14, 18, 20],
  notes: [
    fnNote('returns the list values after its last node is removed'),
    ...buildNotes(2),
    N(6, 'Checks whether the head is also the only node.', 'With one node there is no earlier node whose link could be cut.', 'head.next === null means nothing follows the head.', 'Handling this first keeps the loop below from reading cur.next.next on a null.', 'The one-node special case in most list deletions.'),
    N(7, 'Empties the list by setting head to null.', 'Deleting the only node leaves no nodes at all.', 'With head null the reading loop finds nothing.', 'There is no node before the tail to edit, so head itself must change.', 'Clearing a linked list.'),
    N(9, 'Starts a pointer at the head to search for the second-to-last node.', 'The tail is removed by changing the link of the node just before it.', 'cur begins at the first node and only moves forward.', 'A separate pointer keeps head untouched for the answer.', 'Walking to a position in a list.'),
    N(10, 'Keeps going while the node two steps ahead still exists.', 'When cur.next.next is null, cur.next is the tail and cur is the node before it.', 'Looks two nodes ahead so the loop stops one node early.', 'Tracking a separate prev pointer while walking to the tail also works.', 'Finding the second-to-last node of a singly linked list.'),
    N(11, 'Moves cur one node further along.', 'The second-to-last node has not been reached yet.', 'cur.next is the node right after cur.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(13, 'Cuts the link to the tail so cur becomes the new last node.', 'With no node pointing at it, the old tail is no longer part of the list.', 'Setting next to null marks the end of the list.', 'One assignment, instead of rebuilding the list without its last node.', 'Truncating a linked list after a given node.'),
    ...readNotes(15),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'A singly linked list only knows its head, so reaching the node before the tail takes about n steps; only the cur pointer is kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list. Remove its last node and return the list that remains. If the list had only one node, the result is empty.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The values of the remaining list, head first; an empty list if nothing remains.',
    intuition: 'The tail cannot remove itself: it is the node before it whose next pointer must become null. So walk until the node two steps ahead is null, and cut there.',
    bruteForce: 'Copy all values into an array, pop the last one and rebuild the list from the rest: O(n) time and O(n) extra memory.',
    optimal: 'Handle the one-node list, otherwise walk cur until cur.next.next is null and set cur.next = null. O(n) time, O(1) extra memory.',
    edgeCases: ['A single node: there is no node before the tail, so head becomes null.', 'Two nodes: the loop never moves and the head becomes the tail.', 'Repeated values: only the last node goes, even if another holds the same value.'],
    mistakes: ['Walking until cur.next is null, which lands on the tail itself, too late to cut it off.', 'Forgetting the one-node case and reading cur.next.next on null.', 'Setting the tail variable to null, which changes nothing in the list.'],
    hints: ['Which node has to change for the tail to disappear?', 'How can you tell you are standing on the second-to-last node?', 'What is different when the list has exactly one node?'],
    interview: 'Point out why deleting the tail is O(n) in a singly linked list but O(1) with a tail pointer in a doubly linked list, and handle the one-node case before the loop.',
  },
  examples: [
    { name: 'Four nodes', raw: { values: '3, 6, 9, 12' }, why: 'The walk stops at 9 and cuts 12 off.' },
    { name: 'One node', raw: { values: '8' }, why: 'Head and tail are the same node, so the list becomes empty.' },
    { name: 'Two nodes', raw: { values: '1, 0' }, why: 'The loop never moves; the head becomes the tail.' },
    { name: 'Repeated tail value', raw: { values: '4, 4, 4' }, why: 'Only the last of the equal values is removed.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 196 Delete the k-th node ─────────────────────────────

const kthBrute = arrayRoundTrip<ValsK>({
  name: 'Copy to an array, splice out index k − 1, rebuild',
  idea: 'Copy the values into an array, remove the element at index k − 1 and build a new list from the rest. Correct, but it copies and rebuilds every node, using O(n) extra memory to change one link.',
  params: 'values, k',
  does: 'returns the list values after its k-th node (counting from 1) is removed',
  takes: 'values and k',
  edit: '  arr.splice(k - 1, 1);',
  editSyntax: [],
  editNotes: [
    N(10, 'Removes the k-th value, which sits at array index k − 1.', 'Positions are counted from 1, but array indices start at 0.', 'splice(k - 1, 1) deletes one element there and shifts the later ones left.', 'The array makes any position easy to reach, at the price of copying everything first.', 'Removing an element from the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying n values, splicing and rebuilding n − 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ k }, t, w, arr) {
    const [gone] = arr.splice(k - 1, 1);
    t.emit('splice', 10, `Remove ${S(gone)} at index ${S(k - 1)} (position ${S(k)}); arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llDeleteKth: AlgorithmDef<ValsK, Out> = {
  id: 'll-delete-kth',
  title: 'Delete the k-th node of a linked list',
  source: credit(905, 'Deletion of the Kth element of Linked List', 196, 'deletion-of-the-kth-element-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0905'],
  optimalName: 'Walk to node k − 1 and skip its next',
  approaches: [kthBrute],
  fields: [valuesField1, { name: 'k', label: 'k', hint: 'The position to delete, counting the head as 1. From 1 to the number of nodes.' }],
  limits: `${LIMITS1} k from 1 to the number of nodes.`,
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const k = parseNumber(raw, 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > values.input.length) return err('k', `k is ${S(k.input)}, but the list has only ${S(values.input.length)} node(s).`);
    return { ok: true, input: { values: values.input, k: k.input } };
  },
  run({ values, k }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    t.emit('check', 6, k === 1 ? 'k is 1: the node to delete is the head itself.' : `k is ${S(k)}: the node to delete has a node before it.`, w.viz({ head: w.head }), [['k', k]]);
    if (k === 1) {
      const old = w.head;
      w.head = w.nextOf(old);
      t.emit('unlink', 7, `head moves past ${w.label(old)} to ${w.label(w.head)}.`, w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
    } else {
      let prev = w.head;
      t.emit('start', 9, `prev starts at the head, ${w.label(prev)} (position 1).`, w.viz({ prev }), [['prev', w.label(prev)]]);
      for (let s = 1; ; s++) {
        t.emit('check', 10, s < k - 1 ? `s = ${S(s)} < k − 1 = ${S(k - 1)}: prev is not yet just before position ${S(k)}.` : `s = ${S(s)} = k − 1: prev is at position ${S(k - 1)}, just before the node to delete.`, w.viz({ prev }), [['s', s], ['prev', w.label(prev)]]);
        if (s >= k - 1) break;
        prev = w.nextOf(prev);
        t.emit('advance', 11, `Move prev on to ${w.label(prev)} (position ${S(s + 1)}).`, w.viz({ prev }), [['prev', w.label(prev)]]);
      }
      const node = w.get(prev);
      const gone = w.nextOf(prev);
      if (node !== undefined) node.next = w.nextOf(gone);
      t.emit('skip', 13, `${w.label(prev)}.next jumps over ${w.label(gone)} to ${w.label(node?.next ?? null)}; the k-th node is out of the list.`, w.viz({ prev, old: gone }), [['prev', w.label(prev)]]);
    }
    return traceRead(t, w, 15);
  },
  oracle: ({ values, k }) => values.filter((_, i) => i !== k - 1),
  format: fmtList,
  listing: solveFn(
    'values, k',
    BUILD,
    `  if (k === 1) {
    head = head.next;
  } else {
    let prev = head;
    for (let s = 1; s < k - 1; s++) {
      prev = prev.next;
    }
    prev.next = prev.next.next;
  }`,
    READ,
  ),
  syntaxLines: [5, 8, 12, 14, 18, 20],
  notes: [
    fnNote('returns the list values after its k-th node (counting from 1) is removed', 'values and k'),
    ...buildNotes(2),
    N(6, 'Checks whether the node to delete is the head.', 'The head has no node before it, so it is removed by moving head instead.', 'k === 1 means the first position, because positions count from 1.', 'A dummy node placed before the head would remove this special case.', 'The head special case in most list deletions.'),
    N(7, 'Makes the second node the new head.', 'Skipping the first node removes it from the list.', 'head.next is the second node, or null for a one-node list.', 'One assignment; nothing else in the list changes.', 'Deleting the first node of a list.'),
    N(9, 'Starts prev at the head, position 1.', 'Deleting node k means changing the link of node k − 1.', 'prev will move forward until it stands at position k − 1.', 'A pointer to the node itself would be useless: its predecessor holds the link.', 'Walking to a position in a list.'),
    N(10, 'Repeats until prev stands at position k − 1.', 'Node k − 1 is the one whose next pointer must change.', 's is the position prev is on; the loop stops when s reaches k − 1.', 'Counting from 1 here matches the 1-based k and avoids an off-by-one.', 'Walking a fixed number of steps through a list.'),
    N(11, 'Moves prev one node further along.', 'prev has not reached position k − 1 yet.', 'prev.next is the node right after prev.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(13, 'Links node k − 1 straight to node k + 1.', 'With nothing pointing at it any more, node k drops out of the list.', 'prev.next.next is the node after the one being deleted, or null at the tail.', 'One link change instead of rebuilding the list without node k.', 'Removing a node from the middle of a list.'),
    ...readNotes(15),
  ],
  complexity: { time: 'O(k), at most O(n)', space: 'O(1) extra', reason: 'prev walks k − 2 steps to reach position k − 1, then one link changes; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list and a position k, counted from 1 at the head, with 1 ≤ k ≤ the number of nodes. Remove the node at position k and return the list that remains.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the position k.',
    outputFormat: 'The values of the remaining list, head first; an empty list if nothing remains.',
    intuition: 'A node is removed by making the node before it skip over it. So walk to position k − 1 and redirect its next pointer two nodes ahead. Position 1 has no node before it, so it is handled by moving head.',
    bruteForce: 'Copy the values into an array, splice out index k − 1 and build a new list from the rest: O(n) time and O(n) extra memory.',
    optimal: 'If k is 1, move head. Otherwise walk prev to position k − 1 and set prev.next = prev.next.next. O(k) time, O(1) extra memory.',
    edgeCases: ['k = 1 removes the head; on a one-node list the result is empty.', 'k equal to the length removes the tail; prev.next.next is then null.', 'Repeated values: only the node at position k goes, whatever its value.'],
    mistakes: ['Treating k as 0-based and deleting the node after the right one.', 'Walking prev onto node k itself, which is one step too far.', 'Forgetting that k = 1 has no previous node.'],
    hints: ['Which node needs its next pointer changed to remove node k?', 'How many steps from the head reach position k − 1?', 'What is special about k = 1?'],
    interview: 'Ask whether k counts from 0 or 1 and what to do when k is larger than the length; mention the dummy-node trick that removes the k = 1 special case.',
  },
  examples: [
    { name: 'Middle of five', raw: { values: '10, 20, 30, 40, 50', k: '4' }, why: 'prev walks to 30 and makes it skip 40.' },
    { name: 'Head of one', raw: { values: '6', k: '1' }, why: 'Deleting position 1 from a one-node list leaves it empty.' },
    { name: 'The tail', raw: { values: '2, 7, 2', k: '3' }, why: 'k equals the length, so the new next is null; the first 2 stays.' },
    { name: 'Second node', raw: { values: '0, 1', k: '2' }, why: 'prev is already at position 1, so the loop does not move.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    return { values: values.join(', '), k: S(randInt(rand, 1, values.length)) };
  },
};

// ───────────────────────────── 197 Delete the node with value x ─────────────────────────────

const valueBrute = arrayRoundTrip<ValsX>({
  name: 'Copy to an array, remove the first x, rebuild',
  idea: 'Copy the values into an array, find the first x with indexOf, splice it out and build a new list from the rest. Correct, but it copies and rebuilds every node even when x is not there at all.',
  params: 'values, x',
  does: 'returns the list values after the first node holding x is removed',
  takes: 'values and x',
  edit: `  const at = arr.indexOf(x);
  if (at !== -1) {
    arr.splice(at, 1);
  }`,
  editSyntax: [3],
  editNotes: [
    N(10, 'Finds the index of the first value equal to x.', 'That is the value whose node must be deleted.', 'indexOf scans from the front and gives -1 when x is absent.', 'Searching the list directly would avoid the copy (the optimal approach).', 'Locating an element in an array.'),
    N(11, 'Checks that x was actually found.', 'If x is not in the list, nothing is removed.', 'at is -1 exactly when indexOf found no match.', 'Splicing at -1 would wrongly remove the last element.', 'Guarding an optional removal.'),
    N(12, 'Removes the value x from the array.', 'Its node must not appear in the rebuilt list.', 'splice(at, 1) deletes one element and shifts the later ones left.', 'Filtering out every x would also delete later copies, which is not asked for.', 'Removing an element from the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying, searching, splicing and rebuilding are each linear in n, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x }, t, w, arr) {
    const at = arr.indexOf(x);
    t.emit('find', 10, at === -1 ? `${S(x)} is not in arr, so at = -1.` : `The first ${S(x)} is at index ${S(at)}.`, w.viz({ head: w.head }), [['at', at]]);
    t.emit('check', 11, at !== -1 ? 'at is a real index, so there is a value to remove.' : 'at is -1: nothing to remove, the list stays as it is.', w.viz({ head: w.head }), [['at', at]]);
    if (at !== -1) {
      arr.splice(at, 1);
      t.emit('splice', 12, `Remove ${S(x)} at index ${S(at)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    }
    return arr;
  },
});

export const llDeleteValue: AlgorithmDef<ValsX, Out> = {
  id: 'll-delete-value',
  title: 'Delete the node with value x',
  source: credit(891, 'Delete the element with value X', 197, 'delete-the-element-with-value-x'),
  family: 'linked-list',
  catalogueIds: ['t0891'],
  optimalName: 'Find the node before x and skip over it',
  approaches: [valueBrute],
  fields: [valuesField1, { name: 'x', label: 'x', hint: 'The value to delete, 0 to 100. If it appears more than once, only the first is removed.' }],
  limits: `${LIMITS1} x from 0 to 100.`,
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const x = parseNumber(raw, 'x', 0, 100);
    if (!x.ok) return x;
    return { ok: true, input: { values: values.input, x: x.input } };
  },
  run({ values, x }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const atHead = w.val(w.head) === x;
    t.emit('check', 6, atHead ? `The head holds ${S(x)}: it is the node to delete.` : `The head holds ${S(w.val(w.head))}, not ${S(x)}.`, w.viz({ head: w.head }), [['x', x]]);
    if (atHead) {
      const old = w.head;
      w.head = w.nextOf(old);
      t.emit('unlink', 7, `head moves past ${w.label(old)} to ${w.label(w.head)}.`, w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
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
      t.emit('found?', 13, found !== null ? `prev.next is ${w.label(found)}, so there is a node to remove.` : `prev.next is null: ${S(x)} is not in the list, so nothing changes.`, w.viz({ prev, next: found }), [['prev', w.label(prev)]]);
      if (found !== null) {
        const node = w.get(prev);
        if (node !== undefined) node.next = w.nextOf(found);
        t.emit('skip', 14, `${w.label(prev)}.next jumps over ${w.label(found)} to ${w.label(node?.next ?? null)}.`, w.viz({ prev, old: found }), [['prev', w.label(prev)]]);
      }
    }
    return traceRead(t, w, 17);
  },
  oracle({ values, x }) {
    const out: number[] = [];
    let removed = false;
    for (const v of values) {
      if (!removed && v === x) removed = true;
      else out.push(v);
    }
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'values, x',
    BUILD,
    `  if (head.val === x) {
    head = head.next;
  } else {
    let prev = head;
    while (prev.next !== null && prev.next.val !== x) {
      prev = prev.next;
    }
    if (prev.next !== null) {
      prev.next = prev.next.next;
    }
  }`,
    READ,
  ),
  syntaxLines: [5, 8, 12, 15, 16, 20, 22],
  notes: [
    fnNote('returns the list values after the first node holding x is removed', 'values and x'),
    ...buildNotes(2),
    N(6, 'Checks whether the head itself holds x.', 'The head has no node before it, so it is removed by moving head instead.', 'Compares head.val with x; the list is never empty here.', 'A dummy node before the head would remove this special case.', 'The head special case in list deletions.'),
    N(7, 'Makes the second node the new head.', 'Skipping the first node removes it from the list.', 'head.next is the second node, or null for a one-node list.', 'One assignment; nothing else in the list changes.', 'Deleting the first node of a list.'),
    N(9, 'Starts prev at the head to look one node ahead.', 'To delete a node you must stand on the node before it.', 'prev looks at prev.next rather than at itself.', 'Walking cur onto the match would leave no way back to its predecessor.', 'Searching a singly linked list for a node to remove.'),
    N(10, 'Moves on while there is a next node and it does not hold x.', 'The loop stops either just before the first x or at the last node.', 'The null check comes first, so prev.next.val is never read on null.', 'Keeping a separate prev and cur pair is the other common way to write this.', 'Finding the predecessor of a matching node.'),
    N(11, 'Moves prev one node further along.', 'The node after prev did not hold x.', 'prev.next is the node right after prev.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(13, 'Checks whether the search found x before the end.', 'If x is absent, prev.next is null and the list must stay unchanged.', 'A non-null prev.next is the node that holds x.', 'Skipping this check would crash on prev.next.next when x is missing.', 'Guarding an optional removal.'),
    N(14, 'Links prev straight to the node after x.', 'With nothing pointing at it any more, the node holding x drops out.', 'prev.next.next is the node after the match, or null.', 'One link change instead of rebuilding the list without x.', 'Removing a node from the middle of a list.'),
    ...readNotes(17),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'prev may have to walk the whole list to find x or prove it absent; the removal itself is one assignment and only one pointer is kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list and a value x. Remove the first node whose value equals x and return the resulting list. If no node holds x, return the list unchanged. (TakeUForward guarantees x appears at most once; Odyssey also accepts repeats and removes only the first.)',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the value x (0 to 100).',
    outputFormat: 'The values of the resulting list, head first; an empty list if nothing remains.',
    intuition: 'This is deletion by position with the position found by a search. Stand on the node before the match, looking one node ahead, then make it skip over the match.',
    bruteForce: 'Copy the values into an array, find and splice out the first x, rebuild the list: O(n) time and O(n) extra memory.',
    optimal: 'Handle a match at the head by moving head. Otherwise walk prev while prev.next exists and does not hold x, then skip prev.next if it is not null. O(n) time, O(1) extra memory.',
    edgeCases: ['x is not in the list: the answer is the list unchanged.', 'x is at the head: head moves, and a one-node list becomes empty.', 'x is at the tail: prev.next.next is null, so prev becomes the new tail.', 'x = 0 is an ordinary value.'],
    mistakes: ['Walking onto the matching node itself, with no way back to its predecessor.', 'Reading prev.next.val without first checking prev.next is not null.', 'Removing every x when only the first is asked for.'],
    hints: ['To delete a node, which node do you need to be standing on?', 'What should happen when the search reaches the end without a match?', 'Is the head a special case? Why?'],
    interview: 'Clarify first versus all occurrences and what to return when x is missing. Mention the dummy head node, which makes the head case disappear.',
  },
  examples: [
    { name: 'Middle match', raw: { values: '5, 8, 13, 21', x: '13' }, why: 'prev stops at 8 and makes it skip 13.' },
    { name: 'Not present', raw: { values: '3, 4, 5', x: '7' }, why: 'The search reaches the end; the list is returned unchanged.' },
    { name: 'Head match', raw: { values: '9', x: '9' }, why: 'The only node holds x, so the list becomes empty.' },
    { name: 'Tail match', raw: { values: '1, 2, 0', x: '0' }, why: 'The last node goes and 2 becomes the tail; x = 0 is an ordinary value.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    const x = rand() < 0.7 ? (values[randInt(rand, 0, values.length - 1)] ?? 0) : randInt(rand, 0, 100);
    return { values: values.join(', '), x: S(x) };
  },
};

// ───────────────────────────── 198 Insert at the head ─────────────────────────────

const insertBrute = arrayRoundTrip<ValsX>({
  name: 'Copy to an array, put x in front, rebuild',
  idea: 'Copy the values into an array, unshift x onto the front and build a whole new list. Correct, but it copies and recreates all n nodes to add one node that only needed one link.',
  params: 'values, x',
  does: 'returns the list values after a new node holding x is put in front',
  takes: 'values and x',
  edit: '  arr.unshift(x);',
  editSyntax: [],
  editNotes: [
    N(10, 'Puts x at the front of the array.', 'The new value must come first in the rebuilt list.', 'unshift inserts at index 0 and moves every other element one place right.', 'unshift itself is O(n); the pointer version adds the node in O(1).', 'Adding to the front of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, unshifting and rebuilding n + 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x }, t, w, arr) {
    arr.unshift(x);
    t.emit('unshift', 10, `Put ${S(x)} at the front; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llInsertHead: AlgorithmDef<ValsX, Out> = {
  id: 'll-insert-head',
  title: 'Insert at the head of a linked list',
  source: credit(941, 'Insertion at the head of Linked List', 198, 'insertion-at-the-head-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0941'],
  optimalName: 'New node points at the old head',
  approaches: [insertBrute],
  fields: [
    { name: 'values', label: 'List values', hint: `${VALUES_HINT} Leave empty for an empty list.` },
    { name: 'x', label: 'x', hint: 'The value for the new first node, 0 to 100.' },
  ],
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
    const old = w.head;
    w.add(id, x, old);
    w.head = id;
    t.emit('insert', 6, `New ${w.label(id)} points at the old head, ${w.label(old)}, and becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 7);
  },
  oracle: ({ values, x }) => [x].concat(values),
  format: fmtList,
  listing: solveFn('values, x', BUILD, '  head = { val: x, next: head };', READ),
  syntaxLines: [5, 10, 12],
  notes: [
    fnNote('returns the list values after a new node holding x is put in front', 'values and x'),
    ...buildNotes(2),
    N(6, 'Creates a node for x that points at the old head, and makes it the head.', 'The new node must come first, and the old list must follow it unchanged.', 'The right side is evaluated first, so next receives the old head before head is overwritten.', 'One allocation and one link; copying the list to an array and rebuilding it costs O(n).', 'Pushing onto a stack that is built on a linked list.'),
    ...readNotes(7),
  ],
  complexity: { time: 'O(1) to insert (O(n) overall with building and reading)', space: 'O(1) extra', reason: 'The insertion is one new node and one assignment whatever the length; only building the list from the input and reading the answer back walk all n nodes.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list, which may be empty, and a value x. Put a new node holding x in front of the list and return the new list.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100) and the value x (0 to 100).',
    outputFormat: 'The values of the new list, head first; it always has at least the node for x.',
    intuition: 'The new node only needs to know what comes after it, which is the whole old list, reachable through the old head. Point it there, then call it the head.',
    bruteForce: 'Copy the values into an array, unshift x and rebuild every node: O(n) time and O(n) extra memory.',
    optimal: 'head = new node(x, head). One node and one link, O(1) time and O(1) extra memory, even for an empty list.',
    edgeCases: ['An empty list: the new node points at null and becomes the only node.', 'x equal to the current head value: the list simply starts with two equal values.', 'x = 0 is an ordinary value.'],
    mistakes: ['Setting head to the new node before linking it, which loses the old list.', 'Forgetting to return or store the new head, so the caller still sees the old one.', 'Treating the empty list as a special case when the same line already handles it.'],
    hints: ['What should the new node next pointer refer to?', 'In which order must the two pointer changes happen?'],
    interview: 'Note that this is O(1) and that it is exactly how a linked-list stack pushes; show that the empty list needs no special case.',
  },
  examples: [
    { name: 'Three nodes', raw: { values: '2, 3, 4', x: '1' }, why: 'The new 1 points at 2 and becomes the head.' },
    { name: 'Empty list', raw: { values: '', x: '7' }, why: 'The new node points at null and is the whole list.' },
    { name: 'Same as head', raw: { values: '0, 5', x: '0' }, why: 'Equal values are separate nodes; x = 0 is ordinary.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', '), x: S(randInt(rand, 0, 100)) };
  },
};
