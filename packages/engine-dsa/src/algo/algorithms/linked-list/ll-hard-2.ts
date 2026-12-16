import { intList } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import { N, World, credit, err, fmtList, parseNumber, randInt, solveFn } from './kit.js';
import { DBUILD, DREAD, DWorld, dbuildNotes, dllFnNote, dllRoundTrip, dreadNotes, traceDBuild, traceDRead } from './dll-kit.js';

/**
 * Odyssey Sheet linked-list hard problems, part 2 (positions 235–238): cloning a list whose nodes
 * also carry a random pointer, deleting every node with a given key from a doubly linked list,
 * removing duplicates from a sorted doubly linked list, and finding all pairs with a given sum in
 * a sorted doubly linked list. The doubly linked listings follow ./dll-kit.ts (DBUILD on lines
 * 2–9, the problem's own lines from line 10, DREAD reading the answer back along prev).
 *
 * The clone problem builds its own nodes `{ val, next, random }` from two arrays (the values and,
 * for each node, the index its random pointer aims at, or -1) and reads the clone back as
 * `value(randomIndex)` strings, plus two checks: `fresh` (no node of the clone, and no random
 * target, is an original node) and `intact` (the original list's next links are as they were).
 */

const S = String;

// ───────────────────────────── 235 Clone a list with random pointers ─────────────────────────────

interface CloneIn {
  readonly values: number[];
  readonly randoms: number[];
}

interface CloneOut {
  readonly clone: string[];
  readonly fresh: boolean;
  readonly intact: boolean;
}

/** Copies get ids from 10 up, so an id below 10 is always an original node (n ≤ 10). */
const COPY = 10;

function parseClone(raw: Readonly<Record<string, string>>): Parsed<CloneIn> {
  const values = intList(raw['values'], 'values', { min: 1, max: 10, lo: -100, hi: 100 });
  if (!values.ok) return values;
  const randoms = intList(raw['randoms'], 'randoms', { min: 1, max: 10, lo: -1, hi: 9 });
  if (!randoms.ok) return randoms;
  const n = values.input.length;
  if (randoms.input.length !== n) return err('randoms', `There are ${S(n)} value(s) but ${S(randoms.input.length)} random index(es); give one per node.`);
  const bad = randoms.input.find((r) => r >= n);
  if (bad !== undefined) return err('randoms', `Random index ${S(bad)} does not exist: the nodes are numbered 0 to ${S(n - 1)}.`);
  return { ok: true, input: { values: values.input, randoms: randoms.input } };
}

/** Lines 2–7: build the original nodes with next and random links (line 6 is a brace). */
const RBUILD = `  const nodes = values.map((v) => ({ val: v, next: null, random: null }));
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].next = i + 1 < nodes.length ? nodes[i + 1] : null;
    nodes[i].random = randoms[i] === -1 ? null : nodes[randoms[i]];
  }
  const head = nodes[0];`;

/** Reads the clone back and checks it (15 lines; the 6th and 13th are braces). */
const CREAD = `  const pos = new Map();
  let k = 0;
  for (let c = copyHead; c !== null; c = c.next) {
    pos.set(c, k);
    k++;
  }
  const clone = [];
  let fresh = true;
  for (let c = copyHead; c !== null; c = c.next) {
    const r = c.random === null ? -1 : pos.get(c.random);
    clone.push(c.val + '(' + r + ')');
    fresh = fresh && !nodes.includes(c) && !nodes.includes(c.random);
  }
  const intact = nodes.every((n, i) => n.next === (i + 1 < nodes.length ? nodes[i + 1] : null));
  return { clone, fresh, intact };`;

const cloneFnNote = N(
  1,
  'Declares solve, which copies a list whose nodes also have a random pointer and reports the copy.',
  'The playground and the tests call solve with the parsed input: the node values and one random index per node.',
  'The input object is destructured into values and randoms; the real nodes are built inside solve.',
  'Building the nodes in the listing keeps the whole program visible and runnable from plain arrays.',
  'Every clone exercise needs a real original list with real random links to copy.',
);

const rbuildNotes: LineNote[] = [
  N(2, 'Creates one node object per value, not linked to anything yet.', 'The random links can point anywhere, so every node must exist before any link is set.', 'map turns each value into { val, next: null, random: null }; nodes[i] is the node at index i.', 'Keeping them in an array makes "the node at index r" a direct lookup.', 'Building a list whose links are given by index.'),
  N(3, 'Visits every node index once to set its two links.', 'Both the next link and the random link of each node come from the input.', 'i runs from 0 to nodes.length − 1.', 'One loop sets both links, since every node already exists.', 'Wiring up nodes that were created first.'),
  N(4, 'Points each node at the one after it, and the last one at null.', 'That makes the ordinary chain of the list, head to tail.', 'The ternary picks nodes[i + 1] while it exists, otherwise null.', 'Building from the front with an array avoids walking to the tail each time.', 'Linking an array of nodes into a list.'),
  N(5, 'Sets the random link from the given index, or null for -1.', 'Each node random pointer can aim at any node, itself included, or at nothing.', 'randoms[i] is an index into nodes; -1 means the pointer is null.', 'Indexes are how a random pointer can be written down as plain input.', 'Turning an index description into real references.'),
  N(7, 'Names the first node as head.', 'The clone algorithm only receives the head, like the original problem.', 'nodes[0] always exists because the list has at least one node.', 'The nodes array stays only for the final checks, never for the copying itself.', 'Handing a list to an algorithm by its head.'),
];

function creadNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts a map from each clone node to its position in the clone.', 'A random pointer is reported as the index of the node it points at.', 'pos will hold clone node → 0-based index.', 'A Map keyed by node objects gives the index in O(1).', 'Turning references back into indexes.'),
    N(at + 1, 'Starts the position counter at 0.', 'Positions are counted from the clone head, starting at 0 like the input indexes.', 'k grows by one for each clone node visited.', 'Counting by hand keeps the walk a plain list walk.', 'Numbering the nodes of a list.'),
    N(at + 2, 'Walks the clone from its head along next.', 'Every clone node needs its position recorded before random links can be named.', 'c follows next pointers and stops at null.', 'A separate first walk is needed because a random link can point forward.', 'Any full traversal of a list.'),
    N(at + 3, 'Records the position of the current clone node.', 'Later, any random pointer that aims at this node will be reported as this number.', 'pos.set(c, k) stores the node object itself as the key.', 'Keys are the node objects, so an original node will never be found here.', 'Indexing objects by identity.'),
    N(at + 4, 'Moves the counter on to the next position.', 'The next clone node sits one place further from the head.', 'k++ adds one after the current node is recorded.', 'Incrementing after recording makes the head position 0.', 'Counting while walking.'),
    N(at + 6, 'Starts the array of value(randomIndex) strings.', 'The answer shows each clone node value with where its random pointer goes.', 'An empty array that the second walk fills in clone order.', 'Strings like 7(2) show both parts of a node in one entry.', 'Reporting a structure with two kinds of links.'),
    N(at + 7, 'Assumes the clone shares no node with the original until shown otherwise.', 'A real deep copy must be made only of new nodes.', 'fresh starts true and can only be switched off below.', 'Checking every node is the only way to prove nothing is shared.', 'Verifying a deep copy.'),
    N(at + 8, 'Walks the clone a second time.', 'Now every position is known, so each random pointer can be named.', 'c follows next pointers from copyHead until null.', 'Two walks are simpler than resolving forward random links later.', 'Any full traversal of a list.'),
    N(at + 9, 'Finds the index the random pointer aims at, or -1.', 'The answer reports random links as positions in the clone.', 'pos.get only knows clone nodes; a link into the original would give undefined and show up as wrong.', 'Looking up by node identity catches a random pointer that still aims at the old list.', 'Translating a reference into an index.'),
    N(at + 10, 'Adds this node entry, value then random index in brackets.', 'One entry per clone node, in clone order, is the reported copy.', 'String concatenation builds text such as 4(0) or 9(-1).', 'A single string per node keeps the output easy to compare.', 'Formatting a node for output.'),
    N(at + 11, 'Keeps fresh true only if this node and its random target are both new.', 'If either is an original node, the copy is not independent of the original.', 'nodes.includes checks identity against every original node; includes(null) is false.', 'Comparing values would miss sharing, so identity is compared.', 'Proving that a copy is deep.'),
    N(at + 13, 'Checks that every original node still points at its original next node.', 'A clone method that weaves copies into the original must put the original back.', 'every compares each original next with the node that should follow it, or null at the end.', 'Checking the next chain of the original is enough to spot a missed restore.', 'Making sure an algorithm leaves its input unchanged.'),
    N(at + 14, 'Returns the clone entries and the two checks.', 'Together they show the copy is right, fully new, and the original is unharmed.', 'An object with clone, fresh and intact.', 'Returning plain data keeps the answer easy to compare and print.', 'The end of the clone exercise.'),
  ];
}

type RMap = Map<number, number | null>;

function cLabel(w: World, id: number | null): string {
  if (id === null) return 'null';
  return id >= COPY ? `copy ${S(w.val(id))} (#${S(id)})` : w.label(id);
}

/** RBUILD's steps (lines 2–7); original node ids are their indexes. */
function traceRBuild(t: Tracer, w: World, rnd: RMap, values: ReadonlyArray<number>, randoms: ReadonlyArray<number>): void {
  values.forEach((v, i) => {
    w.add(i, v, null);
    rnd.set(i, null);
  });
  t.emit('create', 2, `Create ${S(values.length)} unlinked node(s): ${values.join(', ')}.`, w.viz(), [['nodes', values.length]]);
  for (let i = 0; ; i++) {
    t.emit('check', 3, i < values.length ? `i = ${S(i)}: set both links of node #${S(i)}.` : `i = ${S(i)}: every node has its links.`, w.viz({ i: i < values.length ? i : null }), [['i', i]]);
    if (i >= values.length) break;
    const node = w.get(i);
    if (node !== undefined) node.next = i + 1 < values.length ? i + 1 : null;
    t.emit('link', 4, `${w.label(i)}.next = ${w.label(w.nextOf(i))}.`, w.viz({ i }), [['next', w.label(w.nextOf(i))]]);
    const r = randoms[i] ?? -1;
    rnd.set(i, r === -1 ? null : r);
    t.emit('link', 5, r === -1 ? `randoms[${S(i)}] is -1, so ${w.label(i)}.random = null.` : `${w.label(i)}.random = ${w.label(r)} (index ${S(r)}).`, w.viz({ i, random: r === -1 ? null : r }), [['random', r === -1 ? 'null' : w.label(r)]]);
  }
  w.head = 0;
  t.emit('head', 7, `head is ${w.label(0)}; the clone starts from here.`, w.viz({ head: 0 }), [['head', w.label(0)]]);
}

/** CREAD's steps; reads the real links, so a shared or wrong link gives a wrong answer. */
function traceCRead(t: Tracer, w: World, rnd: RMap, copyHead: number | null, n: number, at: number): CloneOut {
  const pos = new Map<number, number>();
  t.emit('map', at, 'pos starts empty; it will give each clone node its index.', w.viz({ copyHead }), [['pos', '{}']]);
  let k = 0;
  t.emit('set', at + 1, 'k = 0: the clone head will be index 0.', w.viz({ copyHead }), [['k', 0]]);
  for (let c = copyHead, g = 0; g < 50; c = w.nextOf(c), g++) {
    t.emit('check', at + 2, c !== null ? `c is ${cLabel(w, c)}, a clone node to number.` : 'c is null: every clone node has a position.', w.viz({ c }), [['c', cLabel(w, c)]]);
    if (c === null) break;
    pos.set(c, k);
    t.emit('set', at + 3, `pos: ${cLabel(w, c)} → ${S(k)}.`, w.viz({ c }), [['pos size', pos.size]]);
    k++;
    t.emit('count', at + 4, `k becomes ${S(k)} for the next clone node.`, w.viz({ c }), [['k', k]]);
  }
  const clone: string[] = [];
  t.emit('array', at + 6, 'clone starts empty; it will hold value(randomIndex) entries.', w.viz({ copyHead }), [['clone', []]]);
  let fresh = true;
  t.emit('set', at + 7, 'fresh = true until some node turns out to be an original.', w.viz({ copyHead }), [['fresh', true]]);
  for (let c = copyHead, g = 0; g < 50; c = w.nextOf(c), g++) {
    t.emit('check', at + 8, c !== null ? `c is ${cLabel(w, c)}; report it.` : 'c is null: the whole clone is reported.', w.viz({ c }), [['c', cLabel(w, c)]]);
    if (c === null) break;
    const target = rnd.get(c) ?? null;
    const r = target === null ? '-1' : S(pos.get(target));
    t.emit('lookup', at + 9, target === null ? `${cLabel(w, c)}.random is null, so r = -1.` : `${cLabel(w, c)}.random is ${cLabel(w, target)}, at clone index ${r}.`, w.viz({ c, random: target }), [['r', r]]);
    clone.push(`${S(w.val(c))}(${r})`);
    t.emit('push', at + 10, `Add "${S(w.val(c))}(${r})"; clone is now [${clone.join(', ')}].`, w.viz({ c }), [['clone', [...clone]]]);
    fresh = fresh && c >= COPY && (target === null || target >= COPY);
    t.emit('check', at + 11, fresh ? `${cLabel(w, c)} and its random target are new nodes; fresh stays true.` : `fresh is false: an original node is part of the clone.`, w.viz({ c }), [['fresh', fresh]]);
  }
  let intact = true;
  for (let i = 0; i < n; i++) if (w.nextOf(i) !== (i + 1 < n ? i + 1 : null)) intact = false;
  t.emit('check', at + 13, intact ? 'Every original node still points at its original next: the original list is intact.' : 'Some original next link was changed: the original list is damaged.', w.viz({ head: w.head }), [['intact', intact]]);
  t.emit('return', at + 14, `Return clone [${clone.join(', ')}], fresh = ${S(fresh)}, intact = ${S(intact)}.`, w.viz({ head: w.head, copyHead }), [['answer', clone.join(' ')]]);
  return { clone, fresh, intact };
}

const cloneBrute: Approach<CloneIn, CloneOut> = {
  key: 'brute',
  name: 'Map every original node to its copy',
  idea: 'First walk: make a bare copy of every node and remember original → copy in a hash map. Second walk: give each copy its next and random by looking up the copies of the original next and random. Simple and O(n) time, but the map holds n entries of extra memory.',
  listing: solveFn(
    'values, randoms',
    RBUILD,
    `  const map = new Map();
  for (let cur = head; cur !== null; cur = cur.next) {
    map.set(cur, { val: cur.val, next: null, random: null });
  }
  for (let cur = head; cur !== null; cur = cur.next) {
    const copy = map.get(cur);
    copy.next = cur.next === null ? null : map.get(cur.next);
    copy.random = cur.random === null ? null : map.get(cur.random);
  }
  const copyHead = map.get(head);`,
    CREAD,
  ),
  syntaxLines: [6, 11, 16, 23, 30, 33],
  notes: [
    cloneFnNote,
    ...rbuildNotes,
    N(8, 'Starts a map from each original node to its copy.', 'A random pointer can aim at any node, so its copy must be findable from the original in one step.', 'Map keys are node objects, compared by identity.', 'A plain object cannot use nodes as keys; Map can.', 'Copying any graph-shaped structure.'),
    N(9, 'Walks the original list from head to tail.', 'Every original node needs a copy before any copy can be linked.', 'cur follows next pointers and stops at null.', 'Creating all copies first means every lookup below will succeed.', 'The first pass of a two-pass copy.'),
    N(10, 'Creates a bare copy of the current node and stores it in the map.', 'The copy has the same value; its links are filled in during the second walk.', 'map.set(cur, newNode) pairs the original with its copy.', 'Leaving links null for now avoids copies of nodes that do not exist yet.', 'Cloning nodes before wiring them.'),
    N(12, 'Walks the original list a second time.', 'Now every copy exists, so each one can be linked.', 'cur follows next pointers again from head.', 'Linking in a second pass avoids looking ahead at nodes not yet copied.', 'The second pass of a two-pass copy.'),
    N(13, 'Fetches the copy that belongs to the current original node.', 'This copy is the one whose links are set on the next two lines.', 'map.get(cur) returns the object stored in the first walk.', 'Looking it up is O(1), so the whole pass stays linear.', 'Translating an original reference into its copy.'),
    N(14, 'Points the copy at the copy of the next original node.', 'The clone must follow the same order, using only new nodes.', 'The ternary keeps null at the tail; otherwise map.get(cur.next) gives the next copy.', 'Using cur.next directly would link the clone into the original list.', 'Rebuilding links inside a copied structure.'),
    N(15, 'Points the copy random at the copy of the original random target.', 'The clone random links must aim at clone nodes, in the same positions.', 'null stays null; otherwise map.get(cur.random) gives the matching copy.', 'Copying cur.random itself would share nodes with the original, which is wrong.', 'Copying arbitrary pointers in a graph.'),
    N(17, 'Names the copy of the head as the clone head.', 'The clone starts where the original starts.', 'map.get(head) is the copy made for the first node.', 'No separate tracking is needed because the map already knows it.', 'Returning the entry point of a copied structure.'),
    ...creadNotes(18),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two walks over n nodes with O(1) map work each; the map holds one entry per node, which is the extra memory the interleaving trick removes.' },
  run({ values, randoms }, t) {
    const w = new World();
    const rnd: RMap = new Map();
    traceRBuild(t, w, rnd, values, randoms);
    const map = new Map<number, number>();
    t.emit('map', 8, 'map starts empty; it will pair each original node with its copy.', w.viz({ head: w.head }), [['map', '{}']]);
    for (let cur: number | null = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 9, cur !== null ? `cur is ${w.label(cur)}, which still needs a copy.` : 'cur is null: every original node has a copy.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      w.add(COPY + cur, w.val(cur), null);
      rnd.set(COPY + cur, null);
      map.set(cur, COPY + cur);
      t.emit('create', 10, `Make ${cLabel(w, COPY + cur)} and store ${w.label(cur)} → it in map.`, w.viz({ cur, copy: COPY + cur }), [['map size', map.size]]);
    }
    for (let cur: number | null = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 12, cur !== null ? `cur is ${w.label(cur)}; link its copy.` : 'cur is null: every copy is linked.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const copy = map.get(cur) ?? null;
      t.emit('lookup', 13, `copy = map.get(${w.label(cur)}) = ${cLabel(w, copy)}.`, w.viz({ cur, copy }), [['copy', cLabel(w, copy)]]);
      const nx = w.nextOf(cur);
      const cn = w.get(copy);
      if (cn !== undefined) cn.next = nx === null ? null : (map.get(nx) ?? null);
      t.emit('link', 14, nx === null ? `${w.label(cur)} is the tail, so the copy next stays null.` : `copy.next = ${cLabel(w, w.nextOf(copy))}, the copy of ${w.label(nx)}.`, w.viz({ cur, copy }), [['copy.next', cLabel(w, w.nextOf(copy))]]);
      const rt = rnd.get(cur) ?? null;
      if (copy !== null) rnd.set(copy, rt === null ? null : (map.get(rt) ?? null));
      t.emit('link', 15, rt === null ? `${w.label(cur)}.random is null, so copy.random is null too.` : `copy.random = ${cLabel(w, rnd.get(copy ?? -1) ?? null)}, the copy of ${w.label(rt)}.`, w.viz({ cur, copy, random: copy === null ? null : (rnd.get(copy) ?? null) }), [['copy.random', cLabel(w, copy === null ? null : (rnd.get(copy) ?? null))]]);
    }
    const copyHead = map.get(0) ?? null;
    t.emit('set', 17, `copyHead = ${cLabel(w, copyHead)}, the copy of the head.`, w.viz({ head: w.head, copyHead }), [['copyHead', cLabel(w, copyHead)]]);
    return traceCRead(t, w, rnd, copyHead, values.length, 18);
  },
};

export const llCloneRandom: AlgorithmDef<CloneIn, CloneOut> = {
  id: 'll-clone-random',
  title: 'Clone a linked list with next and random pointers',
  source: credit(134, 'Clone a LL with random and next pointer', 235, 'clone-a-ll-with-random-and-next-pointer'),
  family: 'linked-list',
  catalogueIds: ['t0134'],
  optimalName: 'Weave copies between the originals, then unweave',
  approaches: [cloneBrute],
  fields: [
    { name: 'values', label: 'Node values', hint: 'Node values from head to tail, -100 to 100, commas between. 1 to 10 of them.' },
    { name: 'randoms', label: 'Random indexes', hint: 'For each node, the 0-based index of the node its random pointer aims at, or -1 for null. One per value.' },
  ],
  limits: '1–10 nodes, each value -100 to 100; one random index per node, -1 or 0 to n − 1. (The original allows up to 100 000 nodes and values ±10 000; ten keeps every step visible.)',
  parse: parseClone,
  run({ values, randoms }, t) {
    const w = new World();
    const rnd: RMap = new Map();
    traceRBuild(t, w, rnd, values, randoms);
    for (let cur: number | null = w.head; ; cur = w.nextOf(w.nextOf(cur))) {
      t.emit('check', 8, cur !== null ? `cur is ${w.label(cur)}; put its copy right after it.` : 'cur is null: every original is followed by its copy.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const id = COPY + cur;
      w.add(id, w.val(cur), w.nextOf(cur));
      rnd.set(id, null);
      const o = w.get(cur);
      if (o !== undefined) o.next = id;
      t.emit('create', 9, `Insert ${cLabel(w, id)} between ${w.label(cur)} and ${cLabel(w, w.nextOf(id))}.`, w.viz({ cur, copy: id }), [['cur.next', cLabel(w, id)]]);
    }
    for (let cur: number | null = w.head; ; cur = w.nextOf(w.nextOf(cur))) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}; its copy is ${cLabel(w, w.nextOf(cur))}.` : 'cur is null: every copy has its random link.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const rt = rnd.get(cur) ?? null;
      t.emit('check', 12, rt !== null ? `${w.label(cur)}.random is ${w.label(rt)}, so the copy needs a random link too.` : `${w.label(cur)}.random is null; the copy keeps random = null.`, w.viz({ cur, random: rt }), [['cur.random', w.label(rt)]]);
      if (rt !== null) {
        const copy = w.nextOf(cur);
        if (copy !== null) rnd.set(copy, w.nextOf(rt));
        t.emit('link', 13, `cur.next.random = cur.random.next: ${cLabel(w, copy)}.random → ${cLabel(w, w.nextOf(rt))}, the node right after ${w.label(rt)}.`, w.viz({ cur, copy, random: w.nextOf(rt) }), [['copy.random', cLabel(w, w.nextOf(rt))]]);
      }
    }
    const copyHead = w.nextOf(w.head);
    t.emit('set', 16, `copyHead = head.next = ${cLabel(w, copyHead)}, before the lists are separated.`, w.viz({ head: w.head, copyHead }), [['copyHead', cLabel(w, copyHead)]]);
    for (let cur: number | null = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 17, cur !== null ? `cur is ${w.label(cur)}; split it from its copy.` : 'cur is null: the two lists are separated.', w.viz({ cur, copyHead }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const copy = w.nextOf(cur);
      t.emit('set', 18, `copy = cur.next = ${cLabel(w, copy)}.`, w.viz({ cur, copy }), [['copy', cLabel(w, copy)]]);
      const after = w.nextOf(copy);
      const o = w.get(cur);
      if (o !== undefined) o.next = after;
      t.emit('link', 19, `${w.label(cur)}.next goes back to ${w.label(after)}, its original next.`, w.viz({ cur, copy }), [['cur.next', w.label(after)]]);
      t.emit('check', 20, after !== null ? `copy.next is ${w.label(after)}, an original; the copy must skip to that node's copy.` : 'copy.next is null: this copy is the clone tail.', w.viz({ cur, copy }), [['copy.next', w.label(after)]]);
      if (after !== null) {
        const c = w.get(copy);
        if (c !== undefined) c.next = w.nextOf(after);
        t.emit('link', 21, `${cLabel(w, copy)}.next = ${cLabel(w, w.nextOf(copy))}, the next copy.`, w.viz({ cur, copy }), [['copy.next', cLabel(w, w.nextOf(copy))]]);
      }
    }
    return traceCRead(t, w, rnd, copyHead, values.length, 24);
  },
  oracle: ({ values, randoms }) => ({ clone: values.map((v, i) => `${S(v)}(${S(randoms[i] ?? -1)})`), fresh: true, intact: true }),
  format: (o) => `${o.clone.join(' → ')} → null; ${o.fresh ? 'every node is new' : 'some node is shared with the original'}; ${o.intact ? 'original intact' : 'original changed'}`,
  listing: solveFn(
    'values, randoms',
    RBUILD,
    `  for (let cur = head; cur !== null; cur = cur.next.next) {
    cur.next = { val: cur.val, next: cur.next, random: null };
  }
  for (let cur = head; cur !== null; cur = cur.next.next) {
    if (cur.random !== null) {
      cur.next.random = cur.random.next;
    }
  }
  const copyHead = head.next;
  for (let cur = head; cur !== null; cur = cur.next) {
    const copy = cur.next;
    cur.next = copy.next;
    if (copy.next !== null) {
      copy.next = copy.next.next;
    }
  }`,
    CREAD,
  ),
  syntaxLines: [6, 10, 14, 15, 22, 23, 29, 36, 39],
  notes: [
    cloneFnNote,
    ...rbuildNotes,
    N(8, 'Walks the originals only, jumping over each copy as it is added.', 'After a copy is inserted, the next original is two steps ahead.', 'cur.next.next skips the fresh copy and lands on the next original, or null.', 'Stepping by one would visit the copies and copy them again forever.', 'Walking a list that grows while it is walked.'),
    N(9, 'Inserts a copy of cur directly after cur.', 'Placing each copy next to its original means "the copy of X" is simply X.next, no map needed.', 'The new node takes cur.next as its next, then cur.next becomes the new node.', 'This weaving replaces the hash map and its O(n) memory.', 'Interleaving copies to avoid extra memory.'),
    N(11, 'Walks the originals again, still jumping over the copies.', 'Every copy now exists, so its random link can be set.', 'cur moves two steps at a time, as in the first loop.', 'Random links need all copies present, so this cannot be done in the first loop.', 'A second pass over the woven list.'),
    N(12, 'Checks whether this original has a random target at all.', 'A null random stays null in the copy, and null has no next to read.', 'cur.random is either a node or null.', 'Skipping the check would read next of null.', 'Guarding a pointer before following it.'),
    N(13, 'Sets the copy random to the copy of the original random target.', 'Every original is followed by its own copy, so the copy of cur.random is cur.random.next.', 'cur.next is the copy of cur; cur.random.next is the copy of cur.random.', 'This one line is the trick that replaces the map lookup.', 'Using a woven list to find copies in O(1).'),
    N(16, 'Remembers the clone head before the lists are pulled apart.', 'The copy of the head is right after the head and will be the first clone node.', 'head.next is the head copy, read before line 19 changes head.next.', 'Reading it after the split would return the original second node instead.', 'Saving a pointer before rewiring.'),
    N(17, 'Walks the originals to separate the two lists.', 'Each original must get its own next back and each copy must link to the next copy.', 'cur follows next; line 19 has already restored it, so cur moves to the next original.', 'Stepping by cur.next works here because the split happens before the step.', 'Undoing an interleaving.'),
    N(18, 'Takes the copy that sits right after cur.', 'Both cur and its copy need their next links fixed.', 'In the woven list cur.next is always the copy of cur.', 'Naming it keeps the next lines readable.', 'Holding a node before relinking around it.'),
    N(19, 'Gives cur back its original next node.', 'The original list must be left exactly as it was given.', 'copy.next is the next original (or null), which used to be cur.next.', 'Forgetting this leaves the copies woven into the original list.', 'Restoring the input after using it.'),
    N(20, 'Checks whether another original comes after this copy.', 'If so, this copy must link to that original\'s copy; if not, it is the clone tail.', 'copy.next is null only for the copy of the last node.', 'Skipping the check would read next of null at the tail.', 'The tail case of unweaving.'),
    N(21, 'Points the copy at the next copy, skipping the original between them.', 'The clone must contain only copies, in the same order.', 'copy.next is an original; its next is that original\'s copy.', 'Line 19 already moved cur.next, but copy.next still reaches that original here.', 'Splitting one list into two.'),
    ...creadNotes(24),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Three walks over the woven list of 2n nodes; apart from the n copies that form the answer, only a few pointers are used, with no map.' },
  teaching: {
    statement: 'Each node of a singly linked list has a next pointer and a random pointer that may aim at any node of the list or at null. Build a deep copy: brand-new nodes with the same values, where every next and every random link points into the copy, never into the original. The original list must be left as it was.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, -100 to 100) and, for each node, the 0-based index its random pointer aims at, or -1 for null.',
    outputFormat: 'The clone as value(randomIndex) entries from head to tail, then whether every clone node is new (fresh) and whether the original is unchanged (intact).',
    intuition: 'The hard part is the random link: when copying a node, its random target copy may not exist yet, and you need a way to go from an original node to its copy. A map does that. So does putting each copy right after its original, because then the copy of X is just X.next.',
    bruteForce: 'Two walks with a hash map from original to copy: create all copies, then set copy.next = map(next) and copy.random = map(random). O(n) time and O(n) extra memory for the map.',
    optimal: 'Weave: insert each copy right after its original. Set every copy random to original.random.next. Then unweave, restoring each original next and linking each copy to the next copy. O(n) time and O(1) extra memory besides the copies.',
    edgeCases: ['A single node whose random points at itself: the copy random must point at the copy, not the original.', 'Every random is -1: the clone is a plain copy of the list.', 'A random pointer that aims forward at a node not yet copied.', 'Negative and repeated values: identity matters, not value.'],
    mistakes: ['Copying cur.random directly, so the clone points back into the original list.', 'Forgetting to restore the original next links after weaving.', 'Reading cur.random.next when cur.random is null.', 'Saving copyHead after the split instead of before.'],
    hints: ['The trouble is finding "the copy of this node" in O(1). What structure gives that?', 'Can you place each copy somewhere that makes it reachable from its original without a map?', 'After weaving, where is the copy of cur.random?'],
    interview: 'Start with the map version and state its O(n) extra memory, then offer the weaving version. Be explicit about the three passes and about restoring the input list. Mention that values may repeat, so nodes must be matched by identity, not by value.',
  },
  examples: [
    { name: 'Mixed random links', raw: { values: '6, 2, 9, 4', randoms: '2, -1, 0, 3' }, why: 'One random points forward, one is null, one points back and one points at its own node.' },
    { name: 'One node pointing at itself', raw: { values: '-5', randoms: '0' }, why: 'Smallest list; the copy random must aim at the copy, not at the original.' },
    { name: 'Equal values, no randoms', raw: { values: '3, 3, 3', randoms: '-1, -1, -1' }, why: 'Every random is null and the values repeat, so only identity tells nodes apart.' },
    { name: 'All point at the tail', raw: { values: '8, -1, 0, 7, 12', randoms: '4, 4, 4, 4, 4' }, why: 'Every random aims at the last node, which is copied last.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 5 : 100;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    const randoms = Array.from({ length: n }, () => (rand() < 0.25 ? -1 : randInt(rand, 0, n - 1)));
    return { values: values.join(', '), randoms: randoms.join(', ') };
  },
};

// ───────────────────────────── 236 Delete every node holding a key ─────────────────────────────

interface KeyIn {
  readonly values: number[];
  readonly key: number;
}

const SIGNED_HINT = 'Node values from head to tail, -100 to 100, commas between. Up to 10.';

function parseKey(raw: Readonly<Record<string, string>>): Parsed<KeyIn> {
  const values = intList(raw['values'], 'values', { min: 0, max: 10, lo: -100, hi: 100 });
  if (!values.ok) return values;
  const key = parseNumber(raw, 'key', -100, 100);
  if (!key.ok) return key;
  return { ok: true, input: { values: values.input, key: key.input } };
}

/** Signed node values for generators; often a tiny range so the key repeats. */
function genSigned(rand: () => number, min: number): number[] {
  const n = randInt(rand, min, 10);
  const hi = rand() < 0.5 ? 3 : 100;
  return Array.from({ length: n }, () => randInt(rand, -hi, hi));
}

const deleteKeyBrute = dllRoundTrip<KeyIn>({
  name: 'Copy to an array, drop every key, rebuild',
  idea: 'Copy the values into an array, remove every entry equal to key (walking from the back so removals do not shift what is still to be checked), and build a brand-new doubly linked list from what is left. Correct, but it copies and rebuilds every node, where unlinking the matching nodes in place needs no extra memory.',
  params: 'values, key',
  does: 'returns the values of the doubly linked list after every node holding key is deleted',
  takes: 'values and key',
  edit: `  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] === key) {
      arr.splice(i, 1);
    }
  }`,
  editSyntax: [3, 4],
  editNotes: [
    N(14, 'Walks the array from the last index back to the first.', 'Removing an element shifts the later ones left; going backwards means those were already checked.', 'i counts down from arr.length − 1 to 0; an empty array skips the loop.', 'A forward loop would skip the element right after each removal.', 'Deleting from an array while scanning it.'),
    N(15, 'Checks whether this value is the key.', 'Only entries equal to key are deleted; every other value stays in order.', 'A strict equality test on whole numbers.', 'Comparing values is all the array version can do, since it has no nodes.', 'Filtering a sequence by a condition.'),
    N(16, 'Removes the matching value from the array.', 'The rebuilt list must not contain it.', 'splice(i, 1) deletes one element at index i.', 'filter would build a new array in one call; splice keeps the edit visible step by step.', 'Removing an element from an array.'),
  ],
  complexity: { time: 'O(n²) worst case', space: 'O(n)', reason: 'Each splice can shift up to n values, and the array plus the rebuilt nodes take O(n) memory; filter would make it O(n) time but still O(n) memory.' },
  traceEdit({ key }, t, w, arr) {
    for (let i = arr.length - 1; ; i--) {
      t.emit('check', 14, i >= 0 ? `i = ${S(i)}: look at arr[${S(i)}] = ${S(arr[i])}.` : 'i = -1: every value has been checked.', w.viz({ head: w.head }), [['i', i]]);
      if (i < 0) break;
      const hit = arr[i] === key;
      t.emit('compare', 15, hit ? `${S(arr[i])} equals key ${S(key)}, so it goes.` : `${S(arr[i])} is not key ${S(key)}, so it stays.`, w.viz({ head: w.head }), [['arr[i]', arr[i]]]);
      if (hit) {
        arr.splice(i, 1);
        t.emit('splice', 16, `Removed index ${S(i)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
      }
    }
    return arr;
  },
});

export const dllDeleteKey: AlgorithmDef<KeyIn, number[]> = {
  id: 'dll-delete-key',
  title: 'Delete every occurrence of a key in a doubly linked list',
  source: credit(1011, 'Delete all occurrences of a key in DLL', 236, 'delete-all-occurrences-of-a-key-in-dll'),
  family: 'linked-list',
  catalogueIds: ['t1011'],
  optimalName: 'One walk, unlinking each matching node',
  approaches: [deleteKeyBrute],
  fields: [
    { name: 'values', label: 'List values', hint: `${SIGNED_HINT} May be empty.` },
    { name: 'key', label: 'key', hint: 'The value to delete everywhere, -100 to 100.' },
  ],
  limits: '0–10 nodes, each value -100 to 100; key from -100 to 100. (The original allows up to 100 000 nodes and values ±10 000; ten keeps every step visible.)',
  parse: parseKey,
  run({ values, key }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    let cur = w.head;
    t.emit('start', 10, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
    for (let g = 0; g < 50; g++) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}, still inside the list.` : 'cur is null: the whole list has been checked.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const after = w.nextOf(cur);
      t.emit('set', 12, `after = ${w.label(after)}, saved before cur can be unlinked.`, w.viz({ cur, after }), [['after', w.label(after)]]);
      const hit = w.val(cur) === key;
      t.emit('compare', 13, hit ? `${w.label(cur)} holds the key ${S(key)}: delete it.` : `${w.label(cur)} is not the key ${S(key)}: keep it.`, w.viz({ cur, after }), [['cur.val', w.val(cur)]]);
      if (hit) {
        const before = w.prevOf(cur);
        t.emit('check', 14, before !== null ? `cur.prev is ${w.label(before)}, whose next must skip cur.` : 'cur.prev is null: cur is the head, so head itself moves.', w.viz({ cur, after, prev: before }), [['cur.prev', w.label(before)]]);
        if (before !== null) {
          const b = w.get(before);
          if (b !== undefined) b.next = after;
          t.emit('link', 15, `${w.label(before)}.next now jumps to ${w.label(after)}.`, w.viz({ cur, after, prev: before }), [['cur.prev.next', w.label(after)]]);
        } else {
          w.head = after;
          t.emit('head', 17, `head moves to ${w.label(after)}.`, w.viz({ cur, after }), [['head', w.label(w.head)]]);
        }
        t.emit('check', 19, after !== null ? `after is ${w.label(after)}, whose prev must skip cur.` : 'after is null: cur was the tail, no back link to fix.', w.viz({ cur, after, prev: before }), [['after', w.label(after)]]);
        if (after !== null) {
          const a = w.get(after);
          if (a !== undefined) a.prev = before;
          t.emit('link', 20, `${w.label(after)}.prev now points at ${w.label(before)}.`, w.viz({ cur, after, prev: before }), [['after.prev', w.label(before)]]);
        }
        const c = w.get(cur);
        if (c !== undefined) c.prev = null;
        t.emit('cut', 22, `${w.label(cur)}.prev becomes null.`, w.viz({ old: cur, after }), [['cur.prev', 'null']]);
        if (c !== undefined) c.next = null;
        t.emit('cut', 23, `${w.label(cur)}.next becomes null: it is fully detached.`, w.viz({ old: cur, after }), [['cur.next', 'null']]);
      }
      cur = after;
      t.emit('advance', 25, `cur moves on to ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
    }
    return traceDRead(t, w, 27);
  },
  oracle: ({ values, key }) => values.filter((v) => v !== key),
  format: fmtList,
  listing: solveFn(
    'values, key',
    DBUILD,
    `  let cur = head;
  while (cur !== null) {
    const after = cur.next;
    if (cur.val === key) {
      if (cur.prev !== null) {
        cur.prev.next = after;
      } else {
        head = after;
      }
      if (after !== null) {
        after.prev = cur.prev;
      }
      cur.prev = null;
      cur.next = null;
    }
    cur = after;
  }`,
    DREAD,
  ),
  syntaxLines: [7, 9, 16, 18, 21, 24, 26, 30, 34, 36],
  notes: [
    dllFnNote('returns the values of the doubly linked list after every node holding key is deleted', 'values and key'),
    ...dbuildNotes(2),
    N(10, 'Starts cur at the head of the list.', 'Every node must be looked at once, from the first to the last.', 'cur is null straight away when the list is empty, and the loop never runs.', 'A single pointer is enough because each node knows its own prev.', 'Scanning a doubly linked list.'),
    N(11, 'Repeats until cur runs off the end of the list.', 'Any node, including the head and the tail, may hold the key.', 'The loop stops when cur becomes null.', 'A while loop fits because cur is moved by hand on line 25.', 'Walking a list while deleting from it.'),
    N(12, 'Saves the node after cur before cur can be cut out.', 'Deleting cur sets cur.next to null, so the way forward must be kept first.', 'after is cur.next at this moment, or null at the tail.', 'Without it the walk would stop at the first deleted node.', 'Deleting while iterating over a list.'),
    N(13, 'Checks whether cur holds the key.', 'Only matching nodes are deleted; the rest keep their order and links.', 'A strict equality test on the node value.', 'Testing the current node, not the next one, needs no dummy node in a doubly linked list.', 'Filtering a list in place.'),
    N(14, 'Checks whether some node stands before cur.', 'That node next must skip cur; if there is none, cur is the head.', 'cur.prev is null exactly when cur is the first node.', 'Testing the link avoids keeping a separate previous pointer.', 'The head case of doubly linked deletion.'),
    N(15, 'Makes the node before cur point forward past it.', 'cur is leaving, so its left neighbour must lead straight to after.', 'cur.prev reaches that neighbour directly.', 'No walk is needed: the back link hands over the previous node.', 'Unlinking a node from a doubly linked list.'),
    N(17, 'Moves head past the deleted first node.', 'Nothing stands before cur, so the list now starts at after.', 'head = after, which may be null if every node goes.', 'Without this, a key at the front would stay reachable from head.', 'Deleting the head of a list.'),
    N(19, 'Checks whether some node follows cur.', 'That node prev must skip cur; the tail has no such neighbour.', 'after is null only when cur is the last node.', 'Skipping the check would set prev on null at the tail.', 'The tail case of doubly linked deletion.'),
    N(20, 'Points the node after cur back past it.', 'Its prev pointed at cur; now it must point at the node before cur.', 'cur.prev is the left neighbour, or null when cur was the head.', 'Forgetting this leaves the list right forwards but wrong backwards.', 'Keeping both directions consistent.'),
    N(22, 'Clears the deleted node back link.', 'The removed node should not keep a reference into the list.', 'Setting prev to null after lines 15 and 20 have used it.', 'Clearing it earlier would lose the left neighbour needed on line 20.', 'Cleaning up a node after unlinking it.'),
    N(23, 'Clears the deleted node forward link.', 'With both links null the node is fully detached.', 'Setting next to null; the walk already saved after on line 12.', 'Not needed for the answer, but it stops stray code from walking back in.', 'Cleaning up a node after unlinking it.'),
    N(25, 'Moves cur on to the saved next node.', 'Whether cur stayed or was deleted, the walk continues at after.', 'after was read before any link changed, so it is still right.', 'Using cur.next here would be null after a deletion.', 'Advancing safely in a deletion loop.'),
    ...dreadNotes(27),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'One walk visits each node once and every deletion is a fixed number of pointer changes; only cur and after are kept.' },
  teaching: {
    statement: 'Given the head of a doubly linked list and a value key, delete every node whose value equals key and return the head of what is left. The list may be empty, and it may become empty.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each -100 to 100) and key, from -100 to 100.',
    outputFormat: 'The values of the remaining list, head first, read back along the prev links; an empty list if nothing is left.',
    intuition: 'Walk the list once. When a node holds the key, let its two neighbours point past it, exactly as for removing one given node. Save the next node first, because the deleted node will lose its links.',
    bruteForce: 'Copy the values into an array, remove every key and rebuild the list: O(n) extra memory, and splicing can make it O(n²).',
    optimal: 'Walk with cur, saving after = cur.next. If cur.val is key: fix cur.prev.next (or move head), fix after.prev, clear cur links. Move to after. O(n) time, O(1) extra memory.',
    edgeCases: ['Empty list: the answer is empty.', 'Every node holds the key: head ends up null.', 'The key at the head or at the tail.', 'The key does not occur: the list is unchanged.', 'Negative values and a negative key behave like any others.'],
    mistakes: ['Not moving head when the first node is deleted.', 'Advancing with cur.next after cur has been cleared.', 'Fixing only the forward link, so the backward walk still meets deleted nodes.'],
    hints: ['How do you delete one node of a doubly linked list when you are standing on it?', 'What changes when that node is the head?', 'What must you save before cutting a node out?'],
    interview: 'Explain the three cases (head, middle, tail) and show that the null checks cover them. Mention that saving next before unlinking is what keeps the walk going, and that the work is O(n) with O(1) memory.',
  },
  examples: [
    { name: 'Key at both ends', raw: { values: '5, 1, 5, 8, 5', key: '5' }, why: 'The head, a middle node and the tail all hold the key.' },
    { name: 'Every node goes', raw: { values: '-2, -2, -2', key: '-2' }, why: 'Negative key that fills the list, so head becomes null.' },
    { name: 'Key not present', raw: { values: '4, 0, 9', key: '6' }, why: 'Nothing matches, so the list is returned as it was.' },
    { name: 'Empty list', raw: { values: '', key: '3' }, why: 'No nodes at all; the answer is an empty list.' },
  ],
  generate(rand) {
    const values = genSigned(rand, 0);
    const key = values.length > 0 && rand() < 0.75 ? (values[randInt(rand, 0, values.length - 1)] ?? 0) : randInt(rand, -100, 100);
    return { values: values.join(', '), key: S(key) };
  },
};

// ───────────────────────────── 237 Remove duplicates from a sorted DLL ─────────────────────────────

interface Vals {
  readonly values: number[];
}

function parseSorted(raw: Readonly<Record<string, string>>): Parsed<Vals> {
  const values = intList(raw['values'], 'values', { min: 1, max: 10, lo: -100, hi: 100 });
  if (!values.ok) return values;
  const v = values.input;
  for (let i = 1; i < v.length; i++) {
    if ((v[i] ?? 0) < (v[i - 1] ?? 0)) return err('values', `The list must be sorted: ${S(v[i])} comes after ${S(v[i - 1])}.`);
  }
  return { ok: true, input: { values: v } };
}

const dedupBrute = dllRoundTrip<Vals>({
  name: 'Copy to an array, drop repeats, rebuild',
  idea: 'Copy the values into an array, remove every value equal to the one before it (scanning from the back), and build a brand-new doubly linked list from the rest. Correct, but it copies and rebuilds every node, while the sorted order lets the duplicates be unlinked in one in-place walk.',
  params: 'values',
  does: 'returns the values of the sorted doubly linked list with each repeated value kept only once',
  edit: `  for (let i = arr.length - 1; i > 0; i--) {
    if (arr[i] === arr[i - 1]) {
      arr.splice(i, 1);
    }
  }`,
  editSyntax: [3, 4],
  editNotes: [
    N(14, 'Walks the array from the last index down to index 1.', 'Each value is compared with the one before it, and removals must not shift unchecked values.', 'i stops at 1 because index 0 has nothing before it.', 'Going backwards means a removal only shifts values that were already checked.', 'Deleting from an array while scanning it.'),
    N(15, 'Checks whether this value repeats the one before it.', 'The list is sorted, so equal values sit side by side.', 'arr[i] === arr[i - 1] is true for every copy after the first.', 'Comparing neighbours works only because the input is sorted.', 'Finding duplicates in sorted data.'),
    N(16, 'Removes the repeated value.', 'Only the first value of each run of equal values may stay.', 'splice(i, 1) deletes one element at index i.', 'A Set would also remove repeats but ignores that sorting already groups them.', 'Removing an element from an array.'),
  ],
  complexity: { time: 'O(n²) worst case', space: 'O(n)', reason: 'Each splice can shift up to n values, and the array plus the rebuilt nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    for (let i = arr.length - 1; ; i--) {
      t.emit('check', 14, i > 0 ? `i = ${S(i)}: compare arr[${S(i)}] with the value before it.` : 'i has reached 0: nothing is left to compare.', w.viz({ head: w.head }), [['i', i]]);
      if (i <= 0) break;
      const hit = arr[i] === arr[i - 1];
      t.emit('compare', 15, hit ? `${S(arr[i])} equals the value before it, so it is a repeat.` : `${S(arr[i])} differs from ${S(arr[i - 1])}, so it stays.`, w.viz({ head: w.head }), [['arr[i]', arr[i]], ['arr[i-1]', arr[i - 1]]]);
      if (hit) {
        arr.splice(i, 1);
        t.emit('splice', 16, `Removed the repeat at index ${S(i)}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
      }
    }
    return arr;
  },
});

export const dllRemoveDuplicates: AlgorithmDef<Vals, number[]> = {
  id: 'dll-remove-duplicates',
  title: 'Remove duplicates from a sorted doubly linked list',
  source: credit(938, 'Remove duplicates from sorted DLL', 237, 'remove-duplicated-from-sorted-dll'),
  family: 'linked-list',
  catalogueIds: ['t0938'],
  optimalName: 'Unlink each node equal to the one before it',
  approaches: [dedupBrute],
  fields: [{ name: 'values', label: 'Sorted list values', hint: 'Node values from head to tail in non-decreasing order, -100 to 100, commas between. 1 to 10 of them.' }],
  limits: '1–10 nodes in non-decreasing order, each value -100 to 100. (The original allows up to 100 000 nodes and values ±10 000; ten keeps every step visible.)',
  parse: parseSorted,
  run({ values }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    let cur = w.head;
    t.emit('start', 10, `cur starts at the head, ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
    for (let g = 0; g < 50; g++) {
      const nx = w.nextOf(cur);
      const go = cur !== null && nx !== null;
      t.emit('check', 11, go ? `cur is ${w.label(cur)} and a node follows it, so compare them.` : `cur is ${w.label(cur)} with no node after it: nothing is left to compare.`, w.viz({ cur, next: nx }), [['cur', w.label(cur)]]);
      if (!go) break;
      const same = w.val(nx) === w.val(cur);
      t.emit('compare', 12, same ? `The next node holds ${S(w.val(nx))} too: it is a duplicate.` : `The next node holds ${S(w.val(nx))}, not ${S(w.val(cur))}: no duplicate here.`, w.viz({ cur, next: nx }), [['cur.val', w.val(cur)], ['cur.next.val', w.val(nx)]]);
      if (same) {
        const dup = nx;
        t.emit('set', 13, `dup = ${w.label(dup)}, the node to remove.`, w.viz({ cur, dup }), [['dup', w.label(dup)]]);
        const after = w.nextOf(dup);
        const c = w.get(cur);
        if (c !== undefined) c.next = after;
        t.emit('link', 14, `${w.label(cur)}.next now jumps to ${w.label(after)}.`, w.viz({ cur, dup }), [['cur.next', w.label(after)]]);
        t.emit('check', 15, after !== null ? `dup.next is ${w.label(after)}, whose prev must point back at cur.` : 'dup.next is null: dup was the tail, no back link to fix.', w.viz({ cur, dup, after }), [['dup.next', w.label(after)]]);
        if (after !== null) {
          const a = w.get(after);
          if (a !== undefined) a.prev = cur;
          t.emit('link', 16, `${w.label(after)}.prev now points back at ${w.label(cur)}.`, w.viz({ cur, dup, after }), [['dup.next.prev', w.label(cur)]]);
        }
        const d = w.get(dup);
        if (d !== undefined) d.prev = null;
        t.emit('cut', 18, `${w.label(dup)}.prev becomes null.`, w.viz({ cur, old: dup }), [['dup.prev', 'null']]);
        if (d !== undefined) d.next = null;
        t.emit('cut', 19, `${w.label(dup)}.next becomes null: the duplicate is detached; cur stays to check the new next.`, w.viz({ cur, old: dup }), [['dup.next', 'null']]);
      } else {
        cur = nx;
        t.emit('advance', 21, `cur moves on to ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      }
    }
    return traceDRead(t, w, 24);
  },
  oracle: ({ values }) => values.filter((v, i) => i === 0 || v !== values[i - 1]),
  format: fmtList,
  listing: solveFn(
    'values',
    DBUILD,
    `  let cur = head;
  while (cur !== null && cur.next !== null) {
    if (cur.next.val === cur.val) {
      const dup = cur.next;
      cur.next = dup.next;
      if (dup.next !== null) {
        dup.next.prev = cur;
      }
      dup.prev = null;
      dup.next = null;
    } else {
      cur = cur.next;
    }
  }`,
    DREAD,
  ),
  syntaxLines: [7, 9, 17, 20, 22, 23, 27, 31, 33],
  notes: [
    dllFnNote('returns the values of the sorted doubly linked list with each repeated value kept only once'),
    ...dbuildNotes(2),
    N(10, 'Starts cur at the head of the list.', 'The first node always stays: it is the first of its run of equal values.', 'cur will only move on once its next node holds a different value.', 'One pointer is enough because equal values sit next to each other.', 'Scanning a sorted list.'),
    N(11, 'Repeats while cur has a node after it to compare with.', 'A duplicate is always the node right after one with the same value.', 'Both null checks are needed: cur.next is read on the next line.', 'Stopping at the last node avoids reading next of null.', 'Comparing neighbours in a list.'),
    N(12, 'Checks whether the next node repeats cur value.', 'In a sorted list every copy of a value directly follows the first one.', 'cur.next.val === cur.val is true for each extra copy.', 'Comparing with the next node, not the previous, keeps the first copy of each value.', 'Detecting duplicates in sorted data.'),
    N(13, 'Names the duplicate node about to be removed.', 'Its links are needed after cur.next has been changed.', 'dup refers to cur.next before line 14 rewrites it.', 'Without the name, the duplicate and its next would be lost.', 'Holding a node before unlinking it.'),
    N(14, 'Makes cur point forward past the duplicate.', 'The duplicate leaves the forward chain.', 'dup.next is the node after the duplicate, or null.', 'Only one forward link has to change because cur is the left neighbour.', 'Unlinking the node after cur.'),
    N(15, 'Checks whether a node follows the duplicate.', 'That node prev must now point back at cur; the tail has no such node.', 'dup.next is null only when the duplicate was the last node.', 'Skipping the check would set prev on null at the tail.', 'The tail case of doubly linked deletion.'),
    N(16, 'Points the node after the duplicate back at cur.', 'Its prev used to be the duplicate, which is gone.', 'Assigning prev on dup.next, which dup still refers to.', 'Forgetting this breaks the list when read backwards.', 'Keeping both directions consistent.'),
    N(18, 'Clears the duplicate back link.', 'The removed node should not point into the list.', 'Setting prev to null; the list no longer reaches dup.', 'Not needed for the answer, but it leaves a clean detached node.', 'Cleaning up after unlinking.'),
    N(19, 'Clears the duplicate forward link too.', 'With both links null the duplicate is fully detached.', 'Setting next to null after lines 14 and 16 used it.', 'Clearing it before those lines would lose the rest of the list.', 'Cleaning up after unlinking.'),
    N(21, 'Moves cur to the next node, which holds a new value.', 'cur only moves once its run of equal values is fully removed.', 'cur.next differs from cur.val here, so it starts the next run.', 'Moving after every removal would skip a third copy of the same value.', 'Advancing in a deletion loop.'),
    ...dreadNotes(24),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Every step either removes one node or moves cur forward, so there are at most n − 1 steps; only cur and dup are kept.' },
  teaching: {
    statement: 'Given the head of a doubly linked list whose values are in non-decreasing order, remove nodes so that every value appears only once, keeping the first node of each value. Return the head of the result.',
    inputFormat: 'The node values from head to tail in non-decreasing order (1 to 10 of them, each -100 to 100).',
    outputFormat: 'The values of the list after the repeats are removed, head first, read back along the prev links.',
    intuition: 'Sorting puts equal values side by side, so a duplicate is always the node right after a node with the same value. Stand on a node and keep removing its next node while it repeats the value; then move on.',
    bruteForce: 'Copy to an array, drop every value equal to its left neighbour, rebuild the list: O(n) extra memory, O(n²) with splice.',
    optimal: 'With cur on a node: while cur.next has the same value, unlink cur.next (fix cur.next and the following node prev). Otherwise move cur forward. O(n) time, O(1) extra memory.',
    edgeCases: ['A single node: nothing to remove.', 'All values equal: only the head remains.', 'No repeats at all: the list is unchanged.', 'A run of repeats at the tail, where the back-link fix is skipped.', 'Negative values sorted before positive ones.'],
    mistakes: ['Moving cur forward after removing a duplicate, which misses a third equal value.', 'Forgetting to set the prev of the node after the duplicate.', 'Reading cur.next.val without checking that cur.next exists.'],
    hints: ['Where can a duplicate of cur sit in a sorted list?', 'After removing one duplicate, should cur move or stay?', 'Which two links change when the node after cur is removed?'],
    interview: 'Point out that sortedness is what makes the neighbour comparison enough, so no hash set is needed. Walk through a run of three equal values to show why cur must not move after a removal.',
  },
  examples: [
    { name: 'Runs of repeats', raw: { values: '2, 2, 3, 6, 6, 6, 9' }, why: 'A run of two and a run of three; the 6s show why cur must stay after a removal.' },
    { name: 'All equal', raw: { values: '-4, -4, -4, -4' }, why: 'Negative values, all the same, so only the head remains and the tail repeat hits the null case.' },
    { name: 'Nothing to remove', raw: { values: '-7, 0, 5' }, why: 'Every value differs, so cur just walks to the end.' },
    { name: 'One node', raw: { values: '11' }, why: 'Smallest list; the loop never compares anything.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 3 : 100;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi)).sort((a, b) => a - b);
    return { values: values.join(', ') };
  },
};

// ───────────────────────────── 238 Pairs with a given sum in a sorted DLL ─────────────────────────────

interface PairIn {
  readonly values: number[];
  readonly target: number;
}

type Pairs = number[][];

function parsePairs(raw: Readonly<Record<string, string>>): Parsed<PairIn> {
  const values = intList(raw['values'], 'values', { min: 0, max: 10, lo: 1, hi: 100 });
  if (!values.ok) return values;
  const v = values.input;
  for (let i = 1; i < v.length; i++) {
    if ((v[i] ?? 0) <= (v[i - 1] ?? 0)) return err('values', `The values must be distinct and increasing: ${S(v[i])} comes after ${S(v[i - 1])}.`);
  }
  const target = parseNumber(raw, 'target', 1, 200);
  if (!target.ok) return target;
  return { ok: true, input: { values: v, target: target.input } };
}

const fmtPairs = (o: Pairs): string => (o.length === 0 ? 'no pairs' : o.map((p) => `(${S(p[0])}, ${S(p[1])})`).join(' '));

const pairsBrute: Approach<PairIn, Pairs> = {
  key: 'brute',
  name: 'Try every pair of nodes',
  idea: 'For every node a, walk every node b after it and keep the pair when the two values add up to target. Because a always comes before b and the list is increasing, each pair comes out smaller value first and the pairs come out in order of their first value. Simple, but it makes about n²/2 comparisons and ignores the sorted order.',
  listing: solveFn(
    'values, target',
    DBUILD,
    `  const pairs = [];
  for (let a = head; a !== null; a = a.next) {
    for (let b = a.next; b !== null; b = b.next) {
      if (a.val + b.val === target) {
        pairs.push([a.val, b.val]);
      }
    }
  }
  return pairs;`,
  ),
  syntaxLines: [7, 9, 15, 16, 17, 19],
  notes: [
    dllFnNote('returns every pair of node values that add up to target, smaller value first', 'values and target'),
    ...dbuildNotes(2),
    N(10, 'Starts the list of pairs found.', 'Every pair that adds up to target is reported, not just the first one.', 'An empty array that grows by one [a, b] per match.', 'Returning all pairs in one array matches the expected list of pairs.', 'Collecting all answers of a search.'),
    N(11, 'Walks a over every node as the first member of a pair.', 'Each pair is counted once, from its earlier node.', 'a follows next pointers from head to null.', 'Using node a as the smaller member works because the list is increasing.', 'The outer loop of an all-pairs search.'),
    N(12, 'Walks b over every node after a.', 'b must come later than a so no pair is seen twice and no node pairs with itself.', 'b starts at a.next and follows next to null.', 'Starting b at head would repeat each pair in both orders.', 'The inner loop of an all-pairs search.'),
    N(13, 'Checks whether a and b add up to target.', 'Only those pairs belong in the answer.', 'A plain sum compared with target.', 'Every pair is tested, which is why this takes quadratic time.', 'Testing a candidate pair.'),
    N(14, 'Records the pair, smaller value first.', 'a comes before b in an increasing list, so a.val < b.val.', 'push adds [a.val, b.val] to the end, keeping pairs in order of a.', 'No sorting is needed afterwards because the walk order is already right.', 'Reporting a found pair.'),
    N(18, 'Returns every pair found.', 'All pairs of nodes have been tried.', 'The array is empty when no pair adds up to target.', 'Returning plain number pairs keeps the answer easy to compare.', 'The end of an all-pairs search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) extra', reason: 'The two nested walks try n(n − 1)/2 pairs; besides the answer only the two pointers a and b are kept.' },
  run({ values, target }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const pairs: Pairs = [];
    t.emit('array', 10, 'pairs starts empty.', w.viz({ head: w.head }), [['pairs', []]]);
    for (let a = w.head; ; a = w.nextOf(a)) {
      t.emit('check', 11, a !== null ? `a is ${w.label(a)}; pair it with every later node.` : 'a is null: every pair has been tried.', w.viz({ a }), [['a', w.label(a)]]);
      if (a === null) break;
      for (let b = w.nextOf(a); ; b = w.nextOf(b)) {
        t.emit('check', 12, b !== null ? `b is ${w.label(b)}, after a.` : `b is null: no more partners for ${w.label(a)}.`, w.viz({ a, b }), [['b', w.label(b)]]);
        if (b === null) break;
        const sum = w.val(a) + w.val(b);
        t.emit('compare', 13, sum === target ? `${S(w.val(a))} + ${S(w.val(b))} = ${S(sum)}, exactly target.` : `${S(w.val(a))} + ${S(w.val(b))} = ${S(sum)}, not ${S(target)}.`, w.viz({ a, b }), [['sum', sum]]);
        if (sum === target) {
          pairs.push([w.val(a), w.val(b)]);
          t.emit('push', 14, `Record (${S(w.val(a))}, ${S(w.val(b))}); pairs: ${fmtPairs(pairs)}.`, w.viz({ a, b }), [['pairs', pairs.map((p) => [...p])]]);
        }
      }
    }
    t.emit('return', 18, `Return ${fmtPairs(pairs)}.`, w.viz({ head: w.head }), [['answer', pairs.map((p) => [...p])]]);
    return pairs;
  },
};

export const dllPairsSum: AlgorithmDef<PairIn, Pairs> = {
  id: 'dll-pairs-sum',
  title: 'Find all pairs with a given sum in a sorted doubly linked list',
  source: credit(916, 'Find Pairs with Given Sum in Doubly Linked List', 238, 'find-pairs-with-given-sum-in-doubly-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t0916'],
  optimalName: 'Two pointers from the head and the tail',
  approaches: [pairsBrute],
  fields: [
    { name: 'values', label: 'Sorted list values', hint: 'Distinct node values in increasing order, 1 to 100, commas between. Up to 10; may be empty.' },
    { name: 'target', label: 'target', hint: 'The sum a pair must reach, 1 to 200.' },
  ],
  limits: '0–10 nodes with distinct values in increasing order, each 1 to 100; target from 1 to 200. (The original allows up to 100 000 nodes and values up to 100 000; ten keeps every step visible.)',
  parse: parsePairs,
  run({ values, target }, t) {
    const w = new DWorld();
    traceDBuild(t, w, values, 2);
    const pairs: Pairs = [];
    t.emit('array', 10, 'pairs starts empty.', w.viz({ head: w.head }), [['pairs', []]]);
    t.emit('check', 11, w.head === null ? 'head is null: the list is empty, so there are no pairs.' : `head is ${w.label(w.head)}, so the list has nodes.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    if (w.head === null) {
      t.emit('return', 12, 'Return no pairs: an empty list has none.', w.viz(), [['answer', []]]);
      return pairs;
    }
    let right: number | null = w.head;
    t.emit('start', 14, `right starts at the head, ${w.label(right)}, and will walk to the tail.`, w.viz({ right }), [['right', w.label(right)]]);
    for (let g = 0; g < 20; g++) {
      const nx = w.nextOf(right);
      t.emit('check', 15, nx !== null ? `right.next is ${w.label(nx)}, so right is not the tail yet.` : `right.next is null: right is the tail, ${w.label(right)}.`, w.viz({ right }), [['right', w.label(right)]]);
      if (nx === null) break;
      right = nx;
      t.emit('advance', 16, `right moves to ${w.label(right)}.`, w.viz({ right }), [['right', w.label(right)]]);
    }
    let left: number | null = w.head;
    t.emit('start', 18, `left starts at the head, ${w.label(left)}.`, w.viz({ left, right }), [['left', w.label(left)]]);
    for (let g = 0; g < 30; g++) {
      const go = w.val(left) < w.val(right);
      t.emit('check', 19, go ? `${S(w.val(left))} < ${S(w.val(right))}: left is still before right.` : `${S(w.val(left))} is not below ${S(w.val(right))}: the pointers have met or crossed, stop.`, w.viz({ left, right }), [['left', w.label(left)], ['right', w.label(right)]]);
      if (!go) break;
      const sum = w.val(left) + w.val(right);
      t.emit('compute', 20, `sum = ${S(w.val(left))} + ${S(w.val(right))} = ${S(sum)}.`, w.viz({ left, right }), [['sum', sum]]);
      t.emit('compare', 21, sum === target ? `sum equals target ${S(target)}: a pair.` : `sum ${S(sum)} is not target ${S(target)}.`, w.viz({ left, right }), [['target', target]]);
      if (sum === target) {
        pairs.push([w.val(left), w.val(right)]);
        t.emit('push', 22, `Record (${S(w.val(left))}, ${S(w.val(right))}); pairs: ${fmtPairs(pairs)}.`, w.viz({ left, right }), [['pairs', pairs.map((p) => [...p])]]);
        left = w.nextOf(left);
        t.emit('advance', 23, `left moves forward to ${w.label(left)}.`, w.viz({ left, right }), [['left', w.label(left)]]);
        right = w.prevOf(right);
        t.emit('retreat', 24, `right moves back along prev to ${w.label(right)}.`, w.viz({ left, right }), [['right', w.label(right)]]);
      } else if (sum < target) {
        t.emit('compare', 25, `sum ${S(sum)} < target ${S(target)}: a bigger left value is needed.`, w.viz({ left, right }), [['sum', sum]]);
        left = w.nextOf(left);
        t.emit('advance', 26, `left moves forward to ${w.label(left)}.`, w.viz({ left, right }), [['left', w.label(left)]]);
      } else {
        t.emit('compare', 25, `sum ${S(sum)} > target ${S(target)}: a smaller right value is needed.`, w.viz({ left, right }), [['sum', sum]]);
        right = w.prevOf(right);
        t.emit('retreat', 28, `right moves back along prev to ${w.label(right)}.`, w.viz({ left, right }), [['right', w.label(right)]]);
      }
    }
    t.emit('return', 31, `Return ${fmtPairs(pairs)}.`, w.viz({ head: w.head }), [['answer', pairs.map((p) => [...p])]]);
    return pairs;
  },
  oracle: ({ values, target }) => {
    const out: Pairs = [];
    values.forEach((x, i) => {
      values.forEach((y, j) => {
        if (i < j && x + y === target) out.push([x, y]);
      });
    });
    return out;
  },
  format: fmtPairs,
  listing: solveFn(
    'values, target',
    DBUILD,
    `  const pairs = [];
  if (head === null) {
    return pairs;
  }
  let right = head;
  while (right.next !== null) {
    right = right.next;
  }
  let left = head;
  while (left.val < right.val) {
    const sum = left.val + right.val;
    if (sum === target) {
      pairs.push([left.val, right.val]);
      left = left.next;
      right = right.prev;
    } else if (sum < target) {
      left = left.next;
    } else {
      right = right.prev;
    }
  }
  return pairs;`,
  ),
  syntaxLines: [7, 9, 13, 17, 27, 29, 30, 32],
  notes: [
    dllFnNote('returns every pair of node values that add up to target, smaller value first', 'values and target'),
    ...dbuildNotes(2),
    N(10, 'Starts the list of pairs found.', 'Every pair that adds up to target is reported, not just the first one.', 'An empty array that grows by one [left, right] per match.', 'Returning all pairs in one array matches the expected list of pairs.', 'Collecting all answers of a search.'),
    N(11, 'Checks for an empty list.', 'With no nodes there is no tail to find and no pair to report.', 'head is null only when values was empty.', 'Handling it first means right.next below is never read on null.', 'Guarding the empty case of a list algorithm.'),
    N(12, 'Returns no pairs for the empty list.', 'Nothing can add up to target when there are no values.', 'pairs is still the empty array.', 'An early return keeps the main loop free of null checks.', 'Early exit for empty input.'),
    N(14, 'Starts right at the head to look for the tail.', 'The two-pointer search needs a pointer on the largest value, which is the last node.', 'right will walk forward until its next is null.', 'Keeping a tail pointer during building would also work; this keeps the build lines standard.', 'Finding the tail of a list.'),
    N(15, 'Repeats while right is not yet the last node.', 'The tail is the node whose next is null.', 'The condition looks one step ahead, so right stops on the tail itself.', 'Stopping on the tail, not after it, gives a node to start from.', 'Walking to the end of a list.'),
    N(16, 'Moves right one node forward.', 'It has not reached the tail yet.', 'right.next is the following node.', 'Nothing simpler advances along a list.', 'Advancing a pointer.'),
    N(18, 'Starts left at the head, on the smallest value.', 'left and right together cover the smallest and largest values still possible.', 'left will only move forward and right only backward.', 'Starting at both ends is what lets each step rule out a whole set of pairs.', 'The two-pointer technique on sorted data.'),
    N(19, 'Repeats while left is still before right.', 'Once they meet or cross, every possible pair has been covered.', 'Values are distinct and increasing, so left.val < right.val exactly when left comes first.', 'Comparing values avoids a separate check for the two pointers crossing.', 'The stopping rule of a two-pointer search.'),
    N(20, 'Adds the two values under the pointers.', 'This sum decides which pointer may move.', 'left.val is the smallest and right.val the largest value still in play.', 'Computing it once keeps the three cases below simple.', 'Evaluating a candidate pair.'),
    N(21, 'Checks whether the pair hits target exactly.', 'A hit is recorded, and then both pointers can move.', 'A plain equality test on whole numbers.', 'Testing equality first keeps the two other cases about too small or too big.', 'Testing a candidate pair.'),
    N(22, 'Records the pair, smaller value first.', 'left is before right in an increasing list, so left.val is the smaller one.', 'push adds [left.val, right.val]; left only grows, so pairs come out in order.', 'No sorting is needed afterwards because left moves in increasing order.', 'Reporting a found pair.'),
    N(23, 'Moves left forward after a hit.', 'Values are distinct, so left.val cannot pair with any other right value.', 'left.next is the next larger value.', 'Moving only one pointer would retry a sum that can no longer match.', 'Advancing after a match in a two-pointer search.'),
    N(24, 'Moves right backward after a hit, along the prev link.', 'right.val is used up too, for the same reason.', 'right.prev is the next smaller value; this is where the doubly linked list helps.', 'A singly linked list would have no way to step right backwards.', 'Using back links in a two-pointer search.'),
    N(25, 'Checks whether the sum is too small.', 'If so, no pair with this left can reach target, since right is already the largest left.', 'Reached only when the sum is not equal to target.', 'Moving left is the only move that makes the sum bigger.', 'Deciding which pointer to move.'),
    N(26, 'Moves left forward to a larger value.', 'The current left is too small for every remaining right.', 'left.next holds the next larger value.', 'Moving right instead would only make the sum smaller.', 'Narrowing a two-pointer search.'),
    N(28, 'Moves right back to a smaller value.', 'The sum is too big, so the current right is too big for every remaining left.', 'right.prev holds the next smaller value.', 'Moving left instead would only make the sum bigger.', 'Narrowing a two-pointer search.'),
    N(31, 'Returns every pair found.', 'The pointers have met, so every possible pair is covered.', 'The array is empty when no pair adds up to target.', 'Returning plain number pairs keeps the answer easy to compare.', 'The end of a two-pointer search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Finding the tail is one walk, and each loop step moves at least one pointer inward, so there are at most n steps; only left and right are kept.' },
  teaching: {
    statement: 'Given a doubly linked list whose values are distinct and sorted in increasing order, and a number target, find every pair of nodes whose values add up to target. Report each pair as [smaller, larger], with the pairs in increasing order of their smaller value; report no pairs if there are none.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, distinct and increasing, each 1 to 100) and target, from 1 to 200.',
    outputFormat: 'The pairs [a, b] with a < b and a + b = target, in increasing order of a; an empty list when no pair exists.',
    intuition: 'In a sorted list the smallest and largest values sit at the two ends. If their sum is too small, the smallest value is useless with everything; if too big, the largest is. Each comparison throws one value away, so two pointers moving inward find every pair.',
    bruteForce: 'Try every pair of nodes with two nested walks and keep those adding up to target: O(n²) time, O(1) extra memory.',
    optimal: 'Put left on the head and right on the tail. While left.val < right.val: on a hit record it and move both; if the sum is too small move left forward; if too big move right back along prev. O(n) time, O(1) extra memory.',
    edgeCases: ['Empty list: there is no pair.', 'A single node: a node cannot pair with itself.', 'No pair reaches target: the answer is empty.', 'Several pairs: they come out ordered by their smaller value.'],
    mistakes: ['Letting a node pair with itself when target is twice its value.', 'Moving only one pointer after a hit, which retries values already used.', 'Forgetting that the right pointer can move backwards only because the list is doubly linked.'],
    hints: ['Where are the smallest and largest values in a sorted list?', 'If the smallest plus the largest is too big, which value can never be part of a pair?', 'How does a doubly linked list let a pointer walk from the tail towards the head?'],
    interview: 'Start with the O(n²) pair check, then use sortedness for the two-pointer scan. Explain why each move is safe, mention the stopping rule when the pointers meet, and note that prev links make the backward step O(1).',
  },
  examples: [
    { name: 'Two pairs', raw: { values: '1, 3, 4, 6, 8, 11', target: '12' }, why: 'Pairs (1, 11) and (4, 8); after the first hit both pointers move and left moves once more.' },
    { name: 'Sum too big first', raw: { values: '2, 5, 7, 10', target: '9' }, why: '2 + 10 is too big, so right steps back along prev before (2, 7) is found.' },
    { name: 'No pair', raw: { values: '3, 4', target: '20' }, why: 'Even the two largest values fall short, so the answer is empty.' },
    { name: 'One node', raw: { values: '7', target: '14' }, why: '7 + 7 would be 14, but a node cannot pair with itself.' },
    { name: 'Empty list', raw: { values: '', target: '5' }, why: 'No nodes at all, so the early return gives no pairs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 10);
    const hi = rand() < 0.5 ? 20 : 100;
    const set = new Set<number>();
    while (set.size < n) set.add(randInt(rand, 1, hi));
    const values = [...set].sort((a, b) => a - b);
    const a = values[randInt(rand, 0, Math.max(0, n - 1))] ?? 1;
    const b = values[randInt(rand, 0, Math.max(0, n - 1))] ?? 1;
    const target = rand() < 0.7 ? Math.max(1, Math.min(200, a + b)) : randInt(rand, 1, 200);
    return { values: values.join(', '), target: S(target) };
  },
};
