import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import { N, VALUES_HINT, credit, err, fmtList, genValues, parseNumber, parseValues, randInt, solveFn } from './kit.js';
import { DBUILD, DREAD, DWorld, dbuildNotes, dllFnNote, dllRoundTrip, dreadNotes, traceDBuild, traceDRead } from './dll-kit.js';

/**
 * Odyssey Sheet doubly linked list fundamentals (positions 210–216): removing a given node,
 * inserting before the head, before the tail, before the k-th node and before a given node,
 * deleting the head and reversing the list. Every listing follows ./dll-kit.ts: DBUILD builds the
 * list (lines 2–9), the problem's own lines start at line 10, and DREAD reads the answer back
 * along the prev links, so a broken prev pointer shows up as a wrong answer.
 *
 * "A given node" (positions 210 and 214) is a reference to a node that is not the head. The
 * playground cannot hand over a node object, so the input names it by its 1-based position
 * (2 to n) and the listing first walks to it; after that only the node itself is used.
 */

const S = String;

type Out = number[];

interface Vals {
  readonly values: number[];
}

const valuesAtLeast1 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` };
const valuesAtLeast2 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least two.` };
const xField = { name: 'x', label: 'x', hint: 'The value for the new node, 0 to 100.' };
const posField = { name: 'pos', label: 'Given node position', hint: 'Which node is the given one, counting the head as 1. From 2 (never the head) to the number of nodes.' };
const DLL_LIMITS = '1–10 nodes, each value 0 to 100. (The original allows up to 100 nodes; ten keeps every step visible.)';
const DLL_LIMITS_2 = '2–10 nodes, each value 0 to 100. (The original allows up to 100 nodes; ten keeps every step visible.)';

/** The walk `let <name> = head; for (let s = 1; s < <bound>; s++) { <name> = <name>.next; }` at lines 10–12. */
function traceWalk(t: Tracer, w: DWorld, steps: number, name: string, bound: string): number | null {
  let cur = w.head;
  t.emit('start', 10, `${name} starts at the head, ${w.label(cur)} (position 1).`, w.viz({ [name]: cur }), [[name, w.label(cur)]]);
  for (let s = 1; ; s++) {
    t.emit('check', 11, s < steps ? `s = ${S(s)} < ${bound} = ${S(steps)}: keep walking.` : `s = ${S(s)} = ${bound}: ${name} is ${w.label(cur)}, the node wanted.`, w.viz({ [name]: cur }), [['s', s], [name, w.label(cur)]]);
    if (s >= steps) break;
    cur = w.nextOf(cur);
    t.emit('advance', 12, `Move ${name} on to ${w.label(cur)} (position ${S(s + 1)}).`, w.viz({ [name]: cur }), [[name, w.label(cur)]]);
  }
  return cur;
}

/** Notes for that walk at lines 10–12. */
function walkNotes(name: string, bound: string, target: string): LineNote[] {
  return [
    N(10, `Starts ${name} at the head, position 1.`, `The listing has to find ${target} before it can work on it.`, `${name} will move forward until it stands on position ${bound}.`, 'A doubly linked node can fix both its neighbours, so the walk stops on the node itself, not one before.', 'Walking to a position in a list.'),
    N(11, `Repeats until ${name} stands at position ${bound}.`, `Each pass moves one node closer to ${target}.`, `s is the position ${name} is on; the loop stops when s reaches ${bound}.`, `Counting from 1 matches the 1-based ${bound} and avoids an off-by-one.`, 'Walking a fixed number of steps through a list.'),
    N(12, `Moves ${name} one node further along.`, `${name} has not reached position ${bound} yet.`, `${name}.next is the node right after it.`, 'Nothing simpler advances along a linked list.', 'Advancing a pointer through a list.'),
  ];
}

// ───────────────────────────── 210 Remove a given node ─────────────────────────────

interface ValsPos {
  readonly values: number[];
  readonly pos: number;
}

function parseValsPos(raw: Readonly<Record<string, string>>): Parsed<ValsPos> {
  const values = parseValues(raw, 2);
  if (!values.ok) return values;
  const pos = parseNumber(raw, 'pos', 2, 10);
  if (!pos.ok) return pos;
  if (pos.input > values.input.length) return err('pos', `pos is ${S(pos.input)}, but the list has only ${S(values.input.length)} node(s).`);
  return { ok: true, input: { values: values.input, pos: pos.input } };
}

const removeNodeBrute = dllRoundTrip<ValsPos>({
  name: 'Copy to an array, splice out the node, rebuild',
  idea: 'Copy every value into an array, remove the one at index pos − 1 and build a brand-new doubly linked list from the rest. Correct, but it copies and rebuilds every node with two links each, where the given node could unlink itself with two pointer changes.',
  params: 'values, pos',
  does: 'returns the values of the doubly linked list after the given node (at position pos) is removed',
  takes: 'values and pos',
  edit: '  arr.splice(pos - 1, 1);',
  editSyntax: [],
  editNotes: [
    N(14, 'Removes the given node value, which sits at array index pos − 1.', 'Positions count from 1 at the head, while array indices start at 0.', 'splice(pos - 1, 1) deletes one element there and shifts the later ones left.', 'The array makes any position easy to reach, at the price of copying everything first.', 'Removing an element from the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying n values, splicing and rebuilding n − 1 nodes are each linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ pos }, t, w, arr) {
    const [gone] = arr.splice(pos - 1, 1);
    t.emit('splice', 14, `Remove ${S(gone)} at index ${S(pos - 1)} (position ${S(pos)}); arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllRemoveNode: AlgorithmDef<ValsPos, Out> = {
  id: 'dll-remove-node',
  title: 'Remove a given node from a doubly linked list',
  source: credit(820, 'Removing given node in Doubly Linked List', 210, 'removing-given-node-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t0820'],
  optimalName: 'Let the node join its own two neighbours',
  approaches: [removeNodeBrute],
  fields: [valuesAtLeast2, posField],
  limits: `${DLL_LIMITS_2} The given node is named by its position, from 2 to the number of nodes (never the head).`,
  parse: parseValsPos,
  run({ values, pos }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const node = traceWalk(t, w, pos, 'node', 'pos');
    const before = w.prevOf(node);
    const after = w.nextOf(node);
    const b = w.get(before);
    if (b !== undefined) b.next = after;
    t.emit('skip', 14, `node.prev is ${w.label(before)}; its next now jumps over node to ${w.label(after)}.`, w.viz({ node, prev: before, next: after }), [['node.prev.next', w.label(after)]]);
    t.emit('check', 15, after !== null ? `node.next is ${w.label(after)}, whose prev must jump back over node.` : 'node.next is null: the given node is the tail, so no back link needs fixing.', w.viz({ node, prev: before, next: after }), [['node.next', w.label(after)]]);
    if (after !== null) {
      const a = w.get(after);
      if (a !== undefined) a.prev = before;
      t.emit('skip', 16, `${w.label(after)}.prev now points at ${w.label(before)}; node is out of both chains.`, w.viz({ node, prev: before, next: after }), [['node.next.prev', w.label(before)]]);
    }
    const nd = w.get(node);
    if (nd !== undefined) nd.prev = null;
    t.emit('cut', 18, `${w.label(node)}.prev becomes null; it no longer points back into the list.`, w.viz({ old: node }), [['node.prev', 'null']]);
    if (nd !== undefined) nd.next = null;
    t.emit('cut', 19, `${w.label(node)}.next becomes null too: the removed node is fully detached.`, w.viz({ old: node }), [['node.next', 'null']]);
    return traceDRead(t, w, 20);
  },
  oracle: ({ values, pos }) => values.filter((_, i) => i !== pos - 1),
  format: fmtList,
  listing: solveFn(
    'values, pos',
    DBUILD,
    `  let node = head;
  for (let s = 1; s < pos; s++) {
    node = node.next;
  }
  node.prev.next = node.next;
  if (node.next !== null) {
    node.next.prev = node.prev;
  }
  node.prev = null;
  node.next = null;`,
    DREAD,
  ),
  syntaxLines: [7, 9, 13, 17, 23, 27, 29],
  notes: [
    dllFnNote('returns the values of the doubly linked list after the given node (at position pos) is removed', 'values and pos'),
    ...dbuildNotes(2),
    ...walkNotes('node', 'pos', 'the given node'),
    N(14, 'Makes the node before the given one point forward past it.', 'The given node is never the head, so a node before it always exists and its next must skip over it.', 'node.prev reaches that neighbour in one step; node.next is the node after, or null at the tail.', 'No walk from the head is needed: the back link hands over the previous node directly.', 'Unlinking a node from a doubly linked list.'),
    N(15, 'Checks whether some node follows the given one.', 'That node back link must jump over the given node; the tail has no such neighbour.', 'node.next is null exactly when the given node is the last one.', 'Skipping the check would read prev of null when the tail is removed.', 'The tail special case in doubly linked deletions.'),
    N(16, 'Makes the node after the given one point back past it.', 'Its prev pointed at the removed node; now it must point at the node before that.', 'node.prev is the neighbour on the other side, which line 14 already joined forward.', 'Forgetting this leaves a list that reads right forwards but wrong backwards.', 'Keeping both directions of a doubly linked list consistent.'),
    N(18, 'Clears the removed node back link.', 'The removed node should not keep a reference into the list.', 'Setting prev to null; the list itself no longer reaches this node.', 'Not needed for the answer, but it stops stray code from walking back into the list.', 'Cleaning up a node after unlinking it.'),
    N(19, 'Clears the removed node forward link as well.', 'With both links null the node is completely detached.', 'Setting next to null after line 16 has finished using it.', 'Clearing next before lines 14 and 16 would lose the node after it.', 'Cleaning up a node after unlinking it.'),
    ...dreadNotes(20),
  ],
  complexity: { time: 'O(1) for the removal', space: 'O(1) extra', reason: 'With the node in hand, removal is at most four assignments; here the walk to position pos costs O(pos) only because the playground names the node by position.' },
  teaching: {
    statement: 'You are given a reference to one node of a doubly linked list, and that node is guaranteed not to be the head. Remove it from the list so the remaining nodes stay linked in both directions. Here the given node is named by its position pos (2 to n), and the answer is the remaining list.',
    inputFormat: 'The node values from head to tail (2 to 10 of them, each 0 to 100) and pos, the 1-based position of the given node, from 2 to the number of nodes.',
    outputFormat: 'The values of the remaining list, head first, read back along the prev links.',
    intuition: 'The node knows both neighbours. Make the one before it point forward to the one after it, and the one after it (if any) point back to the one before. Nothing else in the list needs to change, and the head never moves because the node is not the head.',
    bruteForce: 'Copy the values into an array, splice out index pos − 1 and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Set node.prev.next = node.next; if node.next is not null, set node.next.prev = node.prev; then clear the node own links. O(1) once the node is in hand, O(1) extra memory.',
    edgeCases: ['The given node is the tail: there is no next node, so only the forward link changes.', 'Two nodes and pos = 2: the head becomes the only node.', 'Repeated values: only the node at the given position goes, not every node with that value.'],
    mistakes: ['Reading node.next.prev when the node is the tail, where node.next is null.', 'Fixing only the forward link, so walking backwards still meets the removed node.', 'Clearing node.next before using it to reach the following node.'],
    hints: ['Which two links point at the node you must remove?', 'Why can you be sure node.prev is never null here?', 'What is different when the node is the last one?'],
    interview: 'Say that this O(1) self-removal is exactly what an LRU cache needs: a hash map gives the node, the doubly linked list removes it without a search. Handle the tail case explicitly.',
  },
  examples: [
    { name: 'Middle node', raw: { values: '1, 3, 5', pos: '2' }, why: 'Node 3 goes: 1 and 5 are joined in both directions.' },
    { name: 'The tail', raw: { values: '1, 3, 7', pos: '3' }, why: 'The given node is last, so there is no back link to fix.' },
    { name: 'Two equal nodes', raw: { values: '4, 4', pos: '2' }, why: 'Only the second 4 goes; the head becomes the only node.' },
    { name: 'Zeros and repeats', raw: { values: '0, 9, 0, 9', pos: '3' }, why: 'The second 0 goes, while the first 0 and both 9s stay.' },
  ],
  generate(rand) {
    const values = genValues(rand, 2);
    return { values: values.join(', '), pos: S(randInt(rand, 2, values.length)) };
  },
};

// ───────────────────────────── 211 Insert before the head ─────────────────────────────

interface ValsX {
  readonly values: number[];
  readonly x: number;
}

function parseValsX(raw: Readonly<Record<string, string>>): Parsed<ValsX> {
  const values = parseValues(raw, 1);
  if (!values.ok) return values;
  const x = parseNumber(raw, 'x', 0, 100);
  if (!x.ok) return x;
  return { ok: true, input: { values: values.input, x: x.input } };
}

const beforeHeadBrute = dllRoundTrip<ValsX>({
  name: 'Copy to an array, put x in front, rebuild',
  idea: 'Copy every value into an array, unshift x onto its front and build a brand-new doubly linked list from it. Correct, but it recreates all n + 1 nodes when only one new node and two links were needed.',
  params: 'values, x',
  does: 'returns the values of the doubly linked list after a node holding x is put before the head',
  takes: 'values and x',
  edit: '  arr.unshift(x);',
  editSyntax: [],
  editNotes: [
    N(14, 'Puts x at the front of the array.', 'The new value must come first in the rebuilt list.', 'unshift inserts at index 0 and shifts every other value one place right.', 'The shift itself is O(n), on top of the copy and the rebuild.', 'Adding to the front of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, shifting them and rebuilding n + 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x }, t, w, arr) {
    arr.unshift(x);
    t.emit('unshift', 14, `Put ${S(x)} in front; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllInsertBeforeHead: AlgorithmDef<ValsX, Out> = {
  id: 'dll-insert-before-head',
  title: 'Insert a node before the head of a doubly linked list',
  source: credit(980, 'Insert node before head in Doubly Linked List', 211, 'insert-node-before-head-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t0980'],
  optimalName: 'Link a new node in front and move head',
  approaches: [beforeHeadBrute],
  fields: [valuesAtLeast1, xField],
  limits: `${DLL_LIMITS} x from 0 to 100.`,
  parse: parseValsX,
  run({ values, x }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const id = values.length;
    const old = w.head;
    w.add(id, x, null, old);
    t.emit('create', 10, `Create ${w.label(id)} with prev = null and next = the head, ${w.label(old)}.`, w.viz({ head: w.head, node: id }), [['node', w.label(id)]]);
    const o = w.get(old);
    if (o !== undefined) o.prev = id;
    t.emit('link', 11, `${w.label(old)}.prev now points back at ${w.label(id)}.`, w.viz({ head: w.head, node: id }), [['head.prev', w.label(id)]]);
    w.head = id;
    t.emit('head', 12, `head moves to ${w.label(id)}, the new first node.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceDRead(t, w, 13);
  },
  oracle: ({ values, x }) => [x, ...values],
  format: fmtList,
  listing: solveFn(
    'values, x',
    DBUILD,
    `  const node = { val: x, prev: null, next: head };
  head.prev = node;
  head = node;`,
    DREAD,
  ),
  syntaxLines: [7, 9, 16, 20, 22],
  notes: [
    dllFnNote('returns the values of the doubly linked list after a node holding x is put before the head', 'values and x'),
    ...dbuildNotes(2),
    N(10, 'Creates the new node already pointing forward at the head.', 'It will be the first node, so nothing is before it and the whole old list follows it.', 'prev is null and next is the current head, set in one object literal.', 'Setting both links at creation leaves only one old link to fix.', 'Pushing onto the front of a doubly linked list.'),
    N(11, 'Points the old head back at the new node.', 'Every link goes both ways: new.next is the old head, so old head.prev must be the new node.', 'The list is never empty here, so head is a real node and has a prev to set.', 'Forgetting this line leaves the list right forwards but broken backwards.', 'Inserting before any node of a doubly linked list.'),
    N(12, 'Moves head to the new node.', 'The new node is now the first one in the list.', 'head simply refers to the new node from here on.', 'Moving head last keeps the old head reachable for the line above.', 'Changing the first node of a list.'),
    ...dreadNotes(13),
  ],
  complexity: { time: 'O(1)', space: 'O(1) extra', reason: 'One node is created and three assignments are made, whatever the length; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list and a value x. Put a new node holding x in front of the current head and return the new head.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the value x, from 0 to 100.',
    outputFormat: 'The values of the new list, head first, read back along the prev links.',
    intuition: 'The new node goes before everything, so it has no prev and its next is the old head. The old head has to learn that a node now stands before it, and head moves to the new node.',
    bruteForce: 'Copy the values into an array, unshift x and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Create node = { val: x, prev: null, next: head }, set head.prev = node, then head = node. O(1) time and O(1) extra memory.',
    edgeCases: ['One node: the new node and the old head end up as a list of two.', 'x equal to the head value: the answer simply starts with two equal values.', 'x = 0 is a valid value like any other.'],
    mistakes: ['Forgetting head.prev = node, so the backward walk stops at the old head.', 'Moving head before linking, which loses the old head.', 'Giving the new node a prev other than null.'],
    hints: ['How many links does a new first node have, and which ones are null?', 'Which old node has to change, and which of its links?', 'In what order must head and the links change?'],
    interview: 'Point out this is O(1), which is why a deque built on a doubly linked list can push at the front in constant time; mention the empty-list case even though the input here never has one.',
  },
  examples: [
    { name: 'Three nodes', raw: { values: '2, 4, 6', x: '1' }, why: 'The new node 1 goes first and 2 learns its new prev.' },
    { name: 'One node', raw: { values: '5', x: '0' }, why: 'Smallest list; x = 0 becomes the head of a two-node list.' },
    { name: 'Same value', raw: { values: '7, 3', x: '7' }, why: 'x equals the head value; the answer starts with two 7s.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', '), x: S(randInt(rand, 0, 100)) };
  },
};

// ───────────────────────────── 212 Insert before the tail ─────────────────────────────

/**
 * Lines 14–20 shared by 212 and 213: a new node holding x is linked in just before `at`
 * (named `name` in the listing); head moves when `at` was the head.
 */
function traceLinkBefore(t: Tracer, w: DWorld, at: number | null, x: number, id: number, name: string): void {
  const before = w.prevOf(at);
  w.add(id, x, before, at);
  t.emit('create', 14, `Create ${w.label(id)} with prev = ${w.label(before)} and next = ${name}, ${w.label(at)}.`, w.viz({ [name]: at, node: id, prev: before }), [['node', w.label(id)]]);
  t.emit('check', 15, before !== null ? `${name}.prev is ${w.label(before)}, which must now point forward at the new node.` : `${name}.prev is null: ${name} is the head, so head itself must move.`, w.viz({ [name]: at, node: id, prev: before }), [[`${name}.prev`, w.label(before)]]);
  if (before !== null) {
    const b = w.get(before);
    if (b !== undefined) b.next = id;
    t.emit('link', 16, `${w.label(before)}.next now points at ${w.label(id)}.`, w.viz({ [name]: at, node: id, prev: before }), [[`${name}.prev.next`, w.label(id)]]);
  } else {
    w.head = id;
    t.emit('head', 18, `head moves to ${w.label(id)}, which now stands before ${w.label(at)}.`, w.viz({ head: w.head, [name]: at }), [['head', w.label(w.head)]]);
  }
  const a = w.get(at);
  if (a !== undefined) a.prev = id;
  t.emit('link', 20, `${w.label(at)}.prev now points back at ${w.label(id)}; the new node is linked both ways.`, w.viz({ head: w.head, [name]: at, node: id }), [[`${name}.prev`, w.label(id)]]);
}

/** Notes for lines 14–20 of 212 and 213. */
function linkBeforeNotes(name: string, which: string): LineNote[] {
  return [
    N(14, `Creates the new node between ${name}.prev and ${name}.`, `The new node must sit right before ${which}, so its neighbours are known already.`, `prev is ${name}.prev (null when ${name} is the head) and next is ${name} itself.`, 'Setting both of the new node links at creation leaves only the two old links to fix.', 'Inserting into a doubly linked list.'),
    N(15, `Checks whether some node stands before ${name}.`, 'That node forward link must now lead to the new node; if there is none, the new node becomes the head.', `${name}.prev is null exactly when ${name} is the first node.`, 'Testing the link works for every position and needs no separate count.', 'The head special case of doubly linked insertion.'),
    N(16, 'Points the node before the new one forward at it.', 'Its next used to lead straight to the old node; now the new node is in between.', `${name}.prev still refers to the old neighbour, because ${name}.prev is only changed on the last line.`, 'Changing it before the last line keeps that neighbour reachable.', 'Splicing a node into a doubly linked list.'),
    N(18, 'Makes the new node the head.', 'Nothing stood before the old node, so the new node is now first.', 'head simply refers to the new node; its prev is already null.', 'There is no previous node to edit, so head itself must change.', 'Inserting at the front of a list.'),
    N(20, `Points ${name} back at the new node.`, `The new node is now directly before ${name}, so ${name}.prev must say so.`, `This is done last because ${name}.prev was needed above to reach the old neighbour.`, 'Doing it first would lose the old neighbour and break the forward chain.', 'Keeping both directions of a doubly linked list consistent.'),
  ];
}

const LINK_BEFORE_SYNTAX_FROM_10 = [13, 17, 19, 24, 28, 30];

const beforeTailBrute = dllRoundTrip<ValsX>({
  name: 'Copy to an array, splice x in before the last, rebuild',
  idea: 'Copy every value into an array, splice x in at index n − 1 and build a brand-new doubly linked list from it. Correct, but it recreates all n + 1 nodes when one new node and four links were needed.',
  params: 'values, x',
  does: 'returns the values of the doubly linked list after a node holding x is put just before the tail',
  takes: 'values and x',
  edit: '  arr.splice(arr.length - 1, 0, x);',
  editSyntax: [],
  editNotes: [
    N(14, 'Inserts x just before the last value of the array.', 'The tail must stay last, so x goes at index arr.length − 1.', 'splice(i, 0, x) removes nothing and puts x at index i, moving the last value right.', 'The array makes the position easy to reach, at the price of copying everything first.', 'Inserting into the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values and rebuilding n + 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x }, t, w, arr) {
    arr.splice(arr.length - 1, 0, x);
    t.emit('splice', 14, `Splice ${S(x)} in before the last value; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllInsertBeforeTail: AlgorithmDef<ValsX, Out> = {
  id: 'dll-insert-before-tail',
  title: 'Insert a node before the tail of a doubly linked list',
  source: credit(985, 'Insert node before tail in Doubly Linked List', 212, 'insert-node-before-tail-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t0985'],
  optimalName: 'Walk to the tail and link the new node before it',
  approaches: [beforeTailBrute],
  fields: [valuesAtLeast1, xField],
  limits: `${DLL_LIMITS} x from 0 to 100.`,
  parse: parseValsX,
  run({ values, x }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    let tail = w.head;
    t.emit('start', 10, `tail starts at the head, ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
    for (;;) {
      const nx = w.nextOf(tail);
      t.emit('check', 11, nx !== null ? `tail.next is ${w.label(nx)}, so this is not the last node yet.` : `tail.next is null: ${w.label(tail)} is the last node.`, w.viz({ tail }), [['tail', w.label(tail)]]);
      if (nx === null) break;
      tail = nx;
      t.emit('advance', 12, `Move tail on to ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
    }
    traceLinkBefore(t, w, tail, x, values.length, 'tail');
    return traceDRead(t, w, 21);
  },
  oracle: ({ values, x }) => [...values.slice(0, -1), x, ...values.slice(-1)],
  format: fmtList,
  listing: solveFn(
    'values, x',
    DBUILD,
    `  let tail = head;
  while (tail.next !== null) {
    tail = tail.next;
  }
  const node = { val: x, prev: tail.prev, next: tail };
  if (tail.prev !== null) {
    tail.prev.next = node;
  } else {
    head = node;
  }
  tail.prev = node;`,
    DREAD,
  ),
  syntaxLines: [7, 9, ...LINK_BEFORE_SYNTAX_FROM_10],
  notes: [
    dllFnNote('returns the values of the doubly linked list after a node holding x is put just before the tail', 'values and x'),
    ...dbuildNotes(2),
    N(10, 'Starts a pointer at the head to find the last node.', 'Only the head is given, so the tail has to be reached by walking.', 'tail begins at the first node and moves forward only.', 'A list that also stored its tail would skip this walk entirely.', 'Walking to the end of a list.'),
    N(11, 'Keeps going while there is a node after tail.', 'When tail.next is null, tail is the last node, the one to insert before.', 'The walk stops on the tail itself, because tail.prev reaches back to its neighbour.', 'A singly linked list would have to stop one node early instead.', 'Finding the last node of a list.'),
    N(12, 'Moves tail one node further along.', 'The last node has not been reached yet.', 'tail.next is the node right after it.', 'Nothing simpler advances along a linked list.', 'Advancing a pointer through a list.'),
    ...linkBeforeNotes('tail', 'the last node'),
    ...dreadNotes(21),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Only the head is given, so reaching the tail walks all n nodes; the insertion itself is one new node and at most four assignments.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list and a value x. Put a new node holding x directly before the last node, so the old tail stays last, and return the head. With one node, the new node becomes the head.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the value x, from 0 to 100.',
    outputFormat: 'The values of the new list, head first, read back along the prev links.',
    intuition: 'Walk to the tail. The new node goes between tail.prev and tail: its prev is tail.prev and its next is tail. Then the node before (if any) points forward to it and the tail points back to it. When the tail is also the head, there is no node before, so head moves instead.',
    bruteForce: 'Copy the values into an array, splice x in at index n − 1 and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Walk tail to the last node, create node = { val: x, prev: tail.prev, next: tail }, set tail.prev.next = node (or head = node when tail.prev is null), then tail.prev = node. O(n) time, O(1) extra memory.',
    edgeCases: ['One node: the tail is the head, so the new node becomes the head and the answer is [x, old value].', 'Two nodes: the new node sits between the head and the tail.', 'x equal to the tail value: two equal values end the list.'],
    mistakes: ['Setting tail.prev = node first, which loses the node that should point forward to the new one.', 'Forgetting that a one-node list changes the head.', 'Appending x after the tail instead of before it.'],
    hints: ['Between which two nodes does the new node go?', 'What if the tail has no previous node?', 'Which old link must be changed last, and why?'],
    interview: 'Note the order of the pointer writes (read tail.prev before overwriting it) and handle the one-node list where the head changes; mention that a stored tail pointer would make this O(1).',
  },
  examples: [
    { name: 'Three nodes', raw: { values: '1, 2, 4', x: '3' }, why: 'tail walks to 4; 3 goes between 2 and 4.' },
    { name: 'One node', raw: { values: '4', x: '6' }, why: 'The tail is also the head, so the new node 6 becomes the head.' },
    { name: 'Two nodes, x = 0', raw: { values: '5, 5', x: '0' }, why: '0 goes between the two equal values.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', '), x: S(randInt(rand, 0, 100)) };
  },
};

// ───────────────────────────── 213 Insert before the k-th node ─────────────────────────────

interface ValsXK {
  readonly values: number[];
  readonly x: number;
  readonly k: number;
}

const beforeKthBrute = dllRoundTrip<ValsXK>({
  name: 'Copy to an array, splice x in at index k − 1, rebuild',
  idea: 'Copy every value into an array, splice x in at index k − 1 and build a brand-new doubly linked list from it. Correct, but it recreates all n + 1 nodes when one new node and four links were needed.',
  params: 'values, x, k',
  does: 'returns the values of the doubly linked list after a node holding x is put before its k-th node',
  takes: 'values, x and k',
  edit: '  arr.splice(k - 1, 0, x);',
  editSyntax: [],
  editNotes: [
    N(14, 'Inserts x at index k − 1, just before the k-th value.', 'Positions count from 1 at the head, array indices from 0, so the k-th value sits at k − 1.', 'splice(k - 1, 0, x) removes nothing and pushes the k-th value and the rest one place right.', 'The array makes any position easy to reach, at the price of copying everything first.', 'Inserting into the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, shifting them and rebuilding n + 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ x, k }, t, w, arr) {
    arr.splice(k - 1, 0, x);
    t.emit('splice', 14, `Splice ${S(x)} in at index ${S(k - 1)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllInsertBeforeKth: AlgorithmDef<ValsXK, Out> = {
  id: 'dll-insert-before-kth',
  title: 'Insert a node before the k-th node of a doubly linked list',
  source: credit(971, 'Insert node before (kth node) in Doubly Linked List', 213, 'insert-node-before-kth-node-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t0971'],
  optimalName: 'Walk to node k and link the new node before it',
  approaches: [beforeKthBrute],
  fields: [valuesAtLeast1, xField, { name: 'k', label: 'k', hint: 'The node to insert before, counting the head as 1. From 1 to the number of nodes.' }],
  limits: `${DLL_LIMITS} x from 0 to 100, k from 1 to the number of nodes.`,
  parse(raw) {
    const base = parseValsX(raw);
    if (!base.ok) return base;
    const k = parseNumber(raw, 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > base.input.values.length) return err('k', `k is ${S(k.input)}, but the list has only ${S(base.input.values.length)} node(s).`);
    return { ok: true, input: { ...base.input, k: k.input } };
  },
  run({ values, x, k }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const cur = traceWalk(t, w, k, 'cur', 'k');
    traceLinkBefore(t, w, cur, x, values.length, 'cur');
    return traceDRead(t, w, 21);
  },
  oracle: ({ values, x, k }) => [...values.slice(0, k - 1), x, ...values.slice(k - 1)],
  format: fmtList,
  listing: solveFn(
    'values, x, k',
    DBUILD,
    `  let cur = head;
  for (let s = 1; s < k; s++) {
    cur = cur.next;
  }
  const node = { val: x, prev: cur.prev, next: cur };
  if (cur.prev !== null) {
    cur.prev.next = node;
  } else {
    head = node;
  }
  cur.prev = node;`,
    DREAD,
  ),
  syntaxLines: [7, 9, ...LINK_BEFORE_SYNTAX_FROM_10],
  notes: [
    dllFnNote('returns the values of the doubly linked list after a node holding x is put before its k-th node', 'values, x and k'),
    ...dbuildNotes(2),
    ...walkNotes('cur', 'k', 'node k'),
    ...linkBeforeNotes('cur', 'node k'),
    ...dreadNotes(21),
  ],
  complexity: { time: 'O(k), at most O(n)', space: 'O(1) extra', reason: 'cur walks k − 1 steps to reach node k, then one node is created and at most four links change; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list, a value x and a position k (1 ≤ k ≤ number of nodes, the head is 1). Put a new node holding x directly before the k-th node, so it becomes the new k-th node, and return the head.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100), the value x (0 to 100) and the position k.',
    outputFormat: 'The values of the new list, head first, read back along the prev links.',
    intuition: 'Stand on node k. The new node goes between cur.prev and cur. Link the new node both ways first, then make the node before (if any) point forward at it and cur point back at it. For k = 1 there is no node before, so head moves.',
    bruteForce: 'Copy the values into an array, splice x in at index k − 1 and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Walk cur to node k, create node = { val: x, prev: cur.prev, next: cur }, set cur.prev.next = node (or head = node when cur.prev is null), then cur.prev = node. O(k) time, O(1) extra memory.',
    edgeCases: ['k = 1: the new node becomes the head.', 'k = n: the new node goes just before the tail, which stays last.', 'One node with k = 1: the answer is [x, old value].', 'Repeated values: k counts positions, not values.'],
    mistakes: ['Walking k steps instead of k − 1 and inserting one place too late.', 'Overwriting cur.prev before using it to reach the node in front.', 'Forgetting to move head when k = 1.'],
    hints: ['After the walk, which node will be the new node next, and which its prev?', 'What is special about k = 1?', 'Why must cur.prev = node be the last pointer write?'],
    interview: 'State the 1-based convention up front, handle k = 1 explicitly, and show that inserting before a known node of a doubly linked list needs no walk from the head at all; only finding the node costs O(k).',
  },
  examples: [
    { name: 'Middle', raw: { values: '10, 20, 30', x: '15', k: '2' }, why: 'cur stops on 20; 15 goes between 10 and 20.' },
    { name: 'k = 1', raw: { values: '8, 9', x: '7', k: '1' }, why: 'There is no node before the head, so head moves to the new node.' },
    { name: 'Before the tail', raw: { values: '3, 3, 3', x: '0', k: '3' }, why: 'x = 0 goes before the last 3; all three 3s remain.' },
    { name: 'One node', raw: { values: '1', x: '2', k: '1' }, why: 'The smallest list; the answer is 2 then 1.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    return { values: values.join(', '), x: S(randInt(rand, 0, 100)), k: S(randInt(rand, 1, values.length)) };
  },
};

// ───────────────────────────── 214 Insert before a given node ─────────────────────────────

interface ValsPosX {
  readonly values: number[];
  readonly pos: number;
  readonly x: number;
}

const beforeNodeBrute = dllRoundTrip<ValsPosX>({
  name: 'Copy to an array, splice x in before the node, rebuild',
  idea: 'Copy every value into an array, splice x in at index pos − 1 and build a brand-new doubly linked list from it. Correct, but it rebuilds every node, when the given node could take a new neighbour with four pointer changes.',
  params: 'values, pos, x',
  does: 'returns the values of the doubly linked list after a node holding x is put before the given node (at position pos)',
  takes: 'values, pos and x',
  edit: '  arr.splice(pos - 1, 0, x);',
  editSyntax: [],
  editNotes: [
    N(14, 'Inserts x at index pos − 1, just before the given node value.', 'The given node is at position pos, which is array index pos − 1.', 'splice(pos - 1, 0, x) removes nothing and pushes the given value and the rest one place right.', 'The array makes the position easy to reach, at the price of copying everything first.', 'Inserting into the middle of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, shifting them and rebuilding n + 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit({ pos, x }, t, w, arr) {
    arr.splice(pos - 1, 0, x);
    t.emit('splice', 14, `Splice ${S(x)} in at index ${S(pos - 1)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllInsertBeforeNode: AlgorithmDef<ValsPosX, Out> = {
  id: 'dll-insert-before-node',
  title: 'Insert before a given node of a doubly linked list',
  source: credit(927, 'Insert before given node in Doubly Linked List', 214, 'insert-before-given-node-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t0927'],
  optimalName: 'Splice the new node in between node.prev and node',
  approaches: [beforeNodeBrute],
  fields: [valuesAtLeast2, posField, xField],
  limits: `${DLL_LIMITS_2} The given node is named by its position, from 2 to the number of nodes (never the head); x from 0 to 100.`,
  parse(raw) {
    const base = parseValsPos(raw);
    if (!base.ok) return base;
    const x = parseNumber(raw, 'x', 0, 100);
    if (!x.ok) return x;
    return { ok: true, input: { ...base.input, x: x.input } };
  },
  run({ values, pos, x }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const node = traceWalk(t, w, pos, 'node', 'pos');
    const before = w.prevOf(node);
    const id = values.length;
    w.add(id, x, before, node);
    t.emit('create', 14, `Create fresh ${w.label(id)} with prev = ${w.label(before)} and next = ${w.label(node)}.`, w.viz({ node, fresh: id, prev: before }), [['fresh', w.label(id)]]);
    const b = w.get(before);
    if (b !== undefined) b.next = id;
    t.emit('link', 15, `${w.label(before)}.next now points at ${w.label(id)} instead of the given node.`, w.viz({ node, fresh: id, prev: before }), [['node.prev.next', w.label(id)]]);
    const nd = w.get(node);
    if (nd !== undefined) nd.prev = id;
    t.emit('link', 16, `${w.label(node)}.prev now points back at ${w.label(id)}; the new node is linked both ways.`, w.viz({ head: w.head, node, fresh: id }), [['node.prev', w.label(id)]]);
    return traceDRead(t, w, 17);
  },
  oracle: ({ values, pos, x }) => [...values.slice(0, pos - 1), x, ...values.slice(pos - 1)],
  format: fmtList,
  listing: solveFn(
    'values, pos, x',
    DBUILD,
    `  let node = head;
  for (let s = 1; s < pos; s++) {
    node = node.next;
  }
  const fresh = { val: x, prev: node.prev, next: node };
  node.prev.next = fresh;
  node.prev = fresh;`,
    DREAD,
  ),
  syntaxLines: [7, 9, 13, 20, 24, 26],
  notes: [
    dllFnNote('returns the values of the doubly linked list after a node holding x is put before the given node (at position pos)', 'values, pos and x'),
    ...dbuildNotes(2),
    ...walkNotes('node', 'pos', 'the given node'),
    N(14, 'Creates the new node between node.prev and node.', 'Its two neighbours are already known from the given node, so both of its links are set at once.', 'prev is node.prev and next is node; fresh is the name of the new node.', 'Setting the new node links first leaves only two old links to fix.', 'Inserting into a doubly linked list.'),
    N(15, 'Points the node before the given one forward at the new node.', 'The given node is never the head, so node.prev always exists and its next must now lead to fresh.', 'node.prev is still the old neighbour, because node.prev changes only on the next line.', 'No head check is needed, which is the whole point of the "never the head" guarantee.', 'Splicing a node into a doubly linked list.'),
    N(16, 'Points the given node back at the new node.', 'fresh now stands directly before node, so node.prev must say so.', 'Done last because line 15 still needed the old node.prev.', 'Swapping lines 15 and 16 would make fresh point forward at itself.', 'Keeping both directions of a doubly linked list consistent.'),
    ...dreadNotes(17),
  ],
  complexity: { time: 'O(1) for the insertion', space: 'O(1) extra', reason: 'With the node in hand, one node is created and three links change; here the walk to position pos costs O(pos) only because the playground names the node by position.' },
  teaching: {
    statement: 'You are given a reference to a node of a doubly linked list (never the head) and a value x. Put a new node holding x directly before the given node. Here the given node is named by its position pos (2 to n), and the answer is the whole list.',
    inputFormat: 'The node values from head to tail (2 to 10 of them, each 0 to 100), pos, the 1-based position of the given node (2 to the number of nodes), and the value x (0 to 100).',
    outputFormat: 'The values of the new list, head first, read back along the prev links.',
    intuition: 'The given node knows the node in front of it. The new node goes between those two: link it to both, then make the node in front point forward at it and the given node point back at it. The head never changes because the given node is not the head.',
    bruteForce: 'Copy the values into an array, splice x in at index pos − 1 and rebuild every node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Create fresh = { val: x, prev: node.prev, next: node }, set node.prev.next = fresh, then node.prev = fresh. O(1) once the node is in hand, O(1) extra memory.',
    edgeCases: ['The given node is the tail: the new node goes second to last and the tail stays last.', 'Two nodes and pos = 2: the new node sits between them.', 'x equal to the given node value: two equal values sit side by side.'],
    mistakes: ['Writing node.prev = fresh before node.prev.next = fresh, which then links fresh to itself.', 'Adding a head check that can never be true and hides the guarantee.', 'Inserting after the given node instead of before it.'],
    hints: ['Which node stands in front of the given node, and how do you reach it without the head?', 'Which two old links change?', 'Why does the order of those two writes matter?'],
    interview: 'Point out that a doubly linked list can insert before a node in O(1) with no head pointer, which a singly linked list cannot do without copying values; stress the write order.',
  },
  examples: [
    { name: 'Middle node', raw: { values: '1, 3, 5', pos: '2', x: '2' }, why: '2 goes between 1 and 3; the head stays the same.' },
    { name: 'The tail', raw: { values: '6, 8, 9', pos: '3', x: '0' }, why: 'x = 0 goes before the tail 9, which stays last.' },
    { name: 'Two nodes', raw: { values: '4, 4', pos: '2', x: '4' }, why: 'Smallest allowed list; three equal values end up in a row.' },
  ],
  generate(rand) {
    const values = genValues(rand, 2);
    return { values: values.join(', '), pos: S(randInt(rand, 2, values.length)), x: S(randInt(rand, 0, 100)) };
  },
};

// ───────────────────────────── 215 Delete the head ─────────────────────────────

const deleteHeadBrute = dllRoundTrip<Vals>({
  name: 'Copy to an array, drop the first, rebuild',
  idea: 'Copy every value into an array, shift off the first one and build a brand-new doubly linked list from the rest. Correct, but it rebuilds n − 1 nodes when moving head and clearing one link would do.',
  params: 'values',
  does: 'returns the values of the doubly linked list after its head is removed',
  edit: '  arr.shift();',
  editSyntax: [],
  editNotes: [
    N(14, 'Removes the first value from the array.', 'The first value belongs to the head, which is the node to delete.', 'shift() takes away index 0 and moves every other value one place left.', 'The shift itself is O(n), on top of the copy and the rebuild.', 'Dequeuing from the front of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values, shifting them and rebuilding n − 1 nodes are linear, and the array plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const gone = arr.shift();
    t.emit('shift', 14, `Drop ${S(gone)} from the front; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const dllDeleteHead: AlgorithmDef<Vals, Out> = {
  id: 'dll-delete-head',
  title: 'Delete the head of a doubly linked list',
  source: credit(879, 'Delete head of Doubly Linked List', 215, 'delete-head-of-dll'),
  family: 'linked-list',
  catalogueIds: ['t0879'],
  optimalName: 'Move head forward and clear its back link',
  approaches: [deleteHeadBrute],
  fields: [valuesAtLeast1],
  limits: DLL_LIMITS,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const old = w.head;
    t.emit('keep', 10, `old keeps hold of the head, ${w.label(old)}, so it can be detached later.`, w.viz({ head: w.head, old }), [['old', w.label(old)]]);
    w.head = w.nextOf(old);
    t.emit('head', 11, w.head !== null ? `head moves on to ${w.label(w.head)}.` : 'head moves on to null: the only node is gone.', w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
    t.emit('check', 12, w.head !== null ? `The new head ${w.label(w.head)} still points back at the old one, so that link must go.` : 'head is null: the list is empty and there is no back link to clear.', w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
    if (w.head !== null) {
      const h = w.get(w.head);
      if (h !== undefined) h.prev = null;
      t.emit('cut', 13, `${w.label(w.head)}.prev becomes null: it is now a proper first node.`, w.viz({ head: w.head, old }), [['head.prev', 'null']]);
    }
    const o = w.get(old);
    if (o !== undefined) o.next = null;
    t.emit('cut', 15, `${w.label(old)}.next becomes null: the old head is fully detached.`, w.viz({ head: w.head, old }), [['old.next', 'null']]);
    return traceDRead(t, w, 16);
  },
  oracle: ({ values }) => values.slice(1),
  format: fmtList,
  listing: solveFn(
    'values',
    DBUILD,
    `  const old = head;
  head = head.next;
  if (head !== null) {
    head.prev = null;
  }
  old.next = null;`,
    DREAD,
  ),
  syntaxLines: [7, 9, 14, 19, 23, 25],
  notes: [
    dllFnNote('returns the values of the doubly linked list after its head is removed'),
    ...dbuildNotes(2),
    N(10, 'Keeps a second name for the current head.', 'head is about to move, and the old node still needs its link cleared afterwards.', 'old refers to the same node object as head does right now.', 'Without it the old head would be unreachable before it is detached.', 'Removing the first node of any linked structure.'),
    N(11, 'Moves head to the second node.', 'Deleting the first node makes the second one the start of the list.', 'head.next is the second node, or null when the list had one node.', 'In a list that is all it takes to drop the front, plus the back link below.', 'Popping from the front of a list or a queue.'),
    N(12, 'Checks whether any node is left.', 'With one node to start with, head is now null and has no prev to clear.', 'head !== null is true whenever the list had two or more nodes.', 'Skipping the check would set prev on null for a one-node list.', 'The one-node special case in doubly linked deletions.'),
    N(13, 'Clears the new head back link.', 'It still points back at the deleted node; a first node must have prev = null.', 'One assignment on the new head.', 'Forgetting it lets the backward walk reach the deleted node again.', 'Keeping both directions of a doubly linked list consistent.'),
    N(15, 'Clears the old head forward link.', 'The removed node should not keep pointing into the list.', 'old.next becomes null; its prev was null already as the first node.', 'Not needed for the answer, but it fully detaches the removed node.', 'Cleaning up a node after unlinking it.'),
    ...dreadNotes(16),
  ],
  complexity: { time: 'O(1)', space: 'O(1) extra', reason: 'Moving head and clearing two links take the same few steps whatever the length; building and reading the list add the O(n) shared by every approach.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list. Remove its first node and return the new head; if the list had only one node, the result is empty.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The values of the remaining list, head first, read back along the prev links; an empty list if nothing remains.',
    intuition: 'The second node becomes the head. In a doubly linked list it still points back at the old head, so that back link must be cleared, unless there is no second node at all.',
    bruteForce: 'Copy the values into an array, shift off the first and rebuild every remaining node with both links: O(n) time and O(n) extra memory.',
    optimal: 'Keep old = head, move head = head.next, clear head.prev when head is not null, and clear old.next. O(1) time and O(1) extra memory.',
    edgeCases: ['One node: head becomes null and the answer is empty.', 'Two nodes: the tail becomes the only node and loses its prev.', 'Repeated values: only the first node goes.'],
    mistakes: ['Leaving the new head prev pointing at the deleted node.', 'Setting head.prev = null without checking that head is not null.', 'Clearing old.next before moving head, which loses the rest of the list.'],
    hints: ['Which node becomes the new head?', 'Which link of that node still refers to the deleted one?', 'What happens when there is no second node?'],
    interview: 'Mention that this is O(1), the dequeue of a deque, and that the one-node case must leave both head and the answer empty.',
  },
  examples: [
    { name: 'Three nodes', raw: { values: '3, 1, 4' }, why: 'head moves to 1, whose prev is cleared.' },
    { name: 'One node', raw: { values: '0' }, why: 'No node is left, so there is no back link to clear and the list is empty.' },
    { name: 'Two equal nodes', raw: { values: '9, 9' }, why: 'Only the first 9 goes; the second becomes a proper head.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 216 Reverse a doubly linked list ─────────────────────────────

const reverseBrute: Approach<Vals, Out> = {
  key: 'brute',
  name: 'Stack the values, then write them back in reverse',
  idea: 'Walk the list pushing every value onto a stack, then walk it again popping values back into the nodes. The links never move; only the values do. It is correct and O(n) time, but the stack costs O(n) extra memory, and in real code a node often carries far more than one number to copy.',
  listing: solveFn(
    'values',
    DBUILD,
    `  const stack = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    stack.push(cur.val);
  }
  for (let cur = head; cur !== null; cur = cur.next) {
    cur.val = stack.pop();
  }`,
    DREAD,
  ),
  syntaxLines: [7, 9, 13, 16, 20, 24, 26],
  notes: [
    dllFnNote('returns the values of the doubly linked list after it is reversed'),
    ...dbuildNotes(2),
    N(10, 'Starts an empty stack for the values.', 'A stack gives values back last-in first-out, which is exactly reverse order.', 'A plain array; push and pop work on its end.', 'This extra array is the O(n) memory the pointer swap avoids.', 'Reversing any sequence with a stack.'),
    N(11, 'Walks the list from head to tail.', 'Every value has to be on the stack before any can be written back.', 'cur follows next pointers and the loop stops when cur becomes null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
    N(12, 'Pushes the current node value onto the stack.', 'After the walk the tail value is on top of the stack.', 'push appends to the end of the array.', 'Nothing simpler records one value per node.', 'Filling a stack from a sequence.'),
    N(14, 'Walks the list from the head again.', 'Each node in turn receives the next value off the stack.', 'The same forward walk as before; the links have not changed.', 'Walking backwards with a second pointer would avoid the stack but is the pointer approach in disguise.', 'A second pass over a linked list.'),
    N(15, 'Writes the top of the stack into the current node.', 'The head gets the old tail value, the second node the old second-to-last value, and so on.', 'pop removes and returns the last pushed value.', 'Only values move; every next and prev link stays exactly as built.', 'Emptying a stack to reverse a sequence.'),
    ...dreadNotes(17),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two walks of n nodes each, and the stack holds all n values at once before the second walk starts.' },
  run({ values }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const stack: number[] = [];
    t.emit('stack', 10, 'stack starts empty; the values will be pushed onto it.', w.viz({ head: w.head }), [['stack', []]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}, so its value goes on the stack.` : 'cur is null: every value is on the stack.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      stack.push(w.val(cur));
      t.emit('push', 12, `Push ${S(w.val(cur))}; the stack (top last) is [${stack.join(', ')}].`, w.viz({ cur }), [['stack', [...stack]]]);
    }
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 14, cur !== null ? `cur is ${w.label(cur)}, which takes the next value off the stack.` : 'cur is null: every node has its new value.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const v = stack.pop() ?? 0;
      const n = w.get(cur);
      if (n !== undefined) n.value = v;
      t.emit('pop', 15, `Pop ${S(v)} into this node; the stack is now [${stack.join(', ')}].`, w.viz({ cur }), [['cur.val', v], ['stack', [...stack]]]);
    }
    return traceDRead(t, w, 17);
  },
};

export const dllReverse: AlgorithmDef<Vals, Out> = {
  id: 'dll-reverse',
  title: 'Reverse a doubly linked list',
  source: credit(601, 'Reverse a Doubly Linked List', 216, 'reverse-a-doubly-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t0601'],
  optimalName: 'Swap prev and next in every node',
  approaches: [reverseBrute],
  fields: [valuesAtLeast1],
  limits: '1–10 nodes, each value 0 to 100. (The original allows up to 10^6 nodes with values up to 10^4; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    let cur = w.head;
    t.emit('start', 10, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
    let front: number | null = null;
    t.emit('start', 11, 'front starts as null; it will end on the old tail, the new head.', w.viz({ cur }), [['front', 'null']]);
    for (;;) {
      t.emit('check', 12, cur !== null ? `cur is ${w.label(cur)}, whose two links still need swapping.` : 'cur is null: every node has had its links swapped.', w.viz({ cur, front }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const n = w.get(cur);
      const back = n?.prev ?? null;
      t.emit('save', 13, `back = cur.prev = ${w.label(back)}, saved before it is overwritten.`, w.viz({ cur, front, back }), [['back', w.label(back)]]);
      const fwd = n?.next ?? null;
      if (n !== undefined) n.prev = fwd;
      t.emit('swap', 14, `cur.prev = cur.next = ${w.label(fwd)}.`, w.viz({ cur, front, back }), [['cur.prev', w.label(fwd)]]);
      if (n !== undefined) n.next = back;
      t.emit('swap', 15, `cur.next = back = ${w.label(back)}; ${w.label(cur)} now points the other way.`, w.viz({ cur, front, back }), [['cur.next', w.label(back)]]);
      front = cur;
      t.emit('front', 16, `front = ${w.label(cur)}, the latest node turned around.`, w.viz({ cur, front }), [['front', w.label(front)]]);
      cur = fwd;
      t.emit('advance', 17, `cur moves along its new prev, the old next: ${w.label(cur)}.`, w.viz({ cur, front }), [['cur', w.label(cur)]]);
    }
    w.head = front;
    t.emit('head', 19, `head = front = ${w.label(front)}, the old tail.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceDRead(t, w, 20);
  },
  oracle: ({ values }) => values.slice().reverse(),
  format: fmtList,
  listing: solveFn(
    'values',
    DBUILD,
    `  let cur = head;
  let front = null;
  while (cur !== null) {
    const back = cur.prev;
    cur.prev = cur.next;
    cur.next = back;
    front = cur;
    cur = cur.prev;
  }
  head = front;`,
    DREAD,
  ),
  syntaxLines: [7, 9, 18, 23, 27, 29],
  notes: [
    dllFnNote('returns the values of the doubly linked list after it is reversed'),
    ...dbuildNotes(2),
    N(10, 'Starts cur at the head to visit every node once.', 'Each node must have its two links swapped, starting from the first.', 'cur will move along the old next links, one node per pass.', 'Visiting each node once is the least work a reversal can do.', 'Walking a whole list.'),
    N(11, 'Starts front, which will remember the last node turned around.', 'When the walk ends, the last node processed is the old tail, which becomes the new head.', 'front stays null only if the list were empty.', 'Reading cur.prev after the loop is impossible because cur is null by then.', 'Remembering the final node of a walk.'),
    N(12, 'Repeats while there is a node to turn around.', 'Every node, head and tail included, needs its links swapped.', 'The loop stops once cur has moved past the old tail.', 'A for loop would hide the unusual step on line 17.', 'Processing every node of a list.'),
    N(13, 'Saves cur.prev before it is overwritten.', 'The next line replaces prev, and its old value is still needed for next.', 'back holds the node before cur, or null for the head.', 'Without a temporary, one of the two links would be lost.', 'Swapping two variables.'),
    N(14, 'Sets cur.prev to the old next.', 'Reversed, the node that came after cur now comes before it.', 'A plain assignment from cur.next, which is still the old value.', 'Order matters: cur.next is changed only on the next line.', 'Swapping the two links of a doubly linked node.'),
    N(15, 'Sets cur.next to the old prev, saved in back.', 'Reversed, the node that came before cur now comes after it.', 'back was read before line 14 changed cur.prev.', 'This finishes the swap without any new node or array.', 'Swapping the two links of a doubly linked node.'),
    N(16, 'Records cur as the latest node turned around.', 'If this is the old tail, it is the new head.', 'A plain assignment every pass; the final one wins.', 'Checking cur.prev === null after the swap would also find the new head.', 'Tracking the last node seen.'),
    N(17, 'Moves cur on along its new prev, which is the old next.', 'The links were just swapped, so the way forward through the old list is now prev.', 'cur.prev now holds what cur.next held before line 14.', 'Using cur.next here would walk back the way it came and loop forever.', 'Advancing after an in-place reversal step.'),
    N(19, 'Makes the old tail the new head.', 'After the swaps, the old tail has prev = null and is first in the reversed list.', 'front holds that node because it was the last one processed.', 'No new list is built: the same nodes are reused with swapped links.', 'Finishing an in-place reversal.'),
    ...dreadNotes(20),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Each of the n nodes has its two links swapped once, using only the pointers cur, front and back.' },
  teaching: {
    statement: 'You are given the head of a non-empty doubly linked list. Reverse it in place, so the old tail becomes the head and every node next and prev point the other way, and return the new head.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The values of the reversed list, head first, read back along the prev links so both directions are checked.',
    intuition: 'In a doubly linked list, reversing means every node simply swaps its prev and next. Walk the list, swap the two links of each node, and remember the last node you swapped: it is the new head.',
    bruteForce: 'Push every value onto a stack, then walk again and pop the values back into the nodes. O(n) time but O(n) extra memory, and it moves data instead of links.',
    optimal: 'For each node: back = cur.prev; cur.prev = cur.next; cur.next = back; front = cur; cur = cur.prev. At the end head = front. O(n) time and O(1) extra memory.',
    edgeCases: ['One node: its links are both null, swapping changes nothing and it stays the head.', 'Two nodes: the tail becomes the head, and the old head gets next = null.', 'A palindrome of values such as 1, 2, 1: the values read the same, but the nodes are still turned around.'],
    mistakes: ['Advancing with cur = cur.next after the swap, which walks backwards into a node already done.', 'Overwriting cur.prev without saving it first.', 'Forgetting to move head to the old tail at the end.'],
    hints: ['What does a reversed doubly linked list look like from the point of view of one node?', 'After swapping, which link leads to the next unvisited node?', 'How do you know which node is the new head when the walk ends?'],
    interview: 'Contrast it with reversing a singly linked list (three pointers prev, cur, next); here a single swap per node is enough. Mention the stack version as the first idea, then improve its space to O(1).',
  },
  examples: [
    { name: 'Four nodes', raw: { values: '1, 2, 3, 4' }, why: 'Every node swaps its links; 4 ends as head and 1 as tail.' },
    { name: 'One node', raw: { values: '0' }, why: 'Both links are null, so the swap changes nothing.' },
    { name: 'Palindrome', raw: { values: '5, 9, 5' }, why: 'The values read the same both ways, yet every node still turns around.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};
