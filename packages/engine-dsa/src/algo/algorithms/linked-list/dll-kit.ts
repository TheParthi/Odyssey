import type { Tracer } from '../../tracer.js';
import type { Approach, LineNote, Viz } from '../../types.js';
import { COLLECT, N, collectNotes, solveFn } from './kit.js';

/**
 * Shared helpers for the Odyssey Sheet's doubly linked list problems (positions 207 onwards).
 * They follow the conventions of ./kit.ts, with nodes `{ val, prev, next }`:
 *
 * - **Input is a plain array** of values, head first. `DBUILD` (8 lines, the 6th and 8th are
 *   braces) builds the list from the back, setting both links of every node.
 * - **Output is a plain array** of the final values, head first. `DREAD` (9 lines, the 4th and 8th
 *   are braces) first walks forwards along `next` to find the last node, then walks backwards
 *   along `prev` collecting the values and reverses them. So the answer is right only if the
 *   `next` chain and the `prev` chain agree: a stale `prev` (say, a head whose prev still points at
 *   a deleted node) shows up as a wrong answer, and the oracle catches it.
 * - **The picture**: the existing `list` picture draws `next` arrows only, so `DWorld.viz` passes
 *   the forward links and the prev links are described in each step's explanation instead.
 * - `dllRoundTrip` is the "copy to an array, edit, rebuild" brute force for doubly linked lists:
 *   DBUILD (lines 2–9), COLLECT from ./kit.ts (10–13), the edit (from line 14), DREBUILD, DREAD.
 */

const S = String;

/** One node as the traced run keeps it: `prev` and `next` are other nodes' ids. */
export interface DNode {
  readonly id: number;
  value: number;
  prev: number | null;
  next: number | null;
}

/** Every node created during one run, and where the list starts. */
export class DWorld {
  readonly nodes: DNode[] = [];
  head: number | null = null;

  add(id: number, value: number, prev: number | null, next: number | null): DNode {
    const node = { id, value, prev, next };
    this.nodes.push(node);
    return node;
  }

  get(id: number | null): DNode | undefined {
    return id === null ? undefined : this.nodes.find((n) => n.id === id);
  }

  val(id: number | null): number {
    return this.get(id)?.value ?? 0;
  }

  nextOf(id: number | null): number | null {
    return this.get(id)?.next ?? null;
  }

  prevOf(id: number | null): number | null {
    return this.get(id)?.prev ?? null;
  }

  /** `node 7 (#2)` or `null`, for explanations and variables. */
  label(id: number | null): string {
    return id === null ? 'null' : `node ${S(this.val(id))} (#${S(id)})`;
  }

  /** The list picture shows next arrows; prev links are told in the explanations. */
  viz(marks: Record<string, number | null> = {}): Viz {
    return { kind: 'list', nodes: this.nodes.map((n) => ({ id: n.id, value: n.value, next: n.next })), head: this.head, marks: { ...marks } };
  }
}

// ───────────────────────────── snippets ─────────────────────────────

/** Builds `head` from `values`, back to front, with both links (8 lines). */
export const DBUILD = `  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    const node = { val: values[i], prev: null, next: head };
    if (head !== null) {
      head.prev = node;
    }
    head = node;
  }`;

/** Builds a fresh doubly linked list from `arr` into `head` (8 lines). */
export const DREBUILD = `  head = null;
  for (let i = arr.length - 1; i >= 0; i--) {
    const node = { val: arr[i], prev: null, next: head };
    if (head !== null) {
      head.prev = node;
    }
    head = node;
  }`;

/** Reads the answer back along prev from the last node, then reverses it (9 lines). */
export const DREAD = `  let last = null;
  for (let cur = head; cur !== null; cur = cur.next) {
    last = cur;
  }
  const out = [];
  for (let cur = last; cur !== null; cur = cur.prev) {
    out.push(cur.val);
  }
  return out.reverse();`;

// ───────────────────────────── notes ─────────────────────────────

/** Line 1 of every doubly linked listing here. */
export function dllFnNote(does: string, takes = 'values'): LineNote {
  return N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input; the values arrive as a plain array.',
    `The input object is destructured into ${takes}; the doubly linked list is built from the values inside solve.`,
    'Building the nodes in the listing keeps both links of every node visible and the program runnable.',
    'Every doubly linked list exercise here starts from the same building lines.',
  );
}

function linkNotes(at: number, src: string, fresh: boolean): LineNote[] {
  return [
    fresh
      ? N(at, 'Throws away the old head so a fresh doubly linked list can be built.', 'The answer is rebuilt from the edited array, node by node.', 'Setting head to null; the old nodes are simply no longer used.', 'Rebuilding costs O(n) time and n new nodes, which the pointer edit avoids.', 'Array round-trips on linked data.')
      : N(at, 'Starts the list as empty: head points at nothing yet.', 'Nodes are added in front of head one by one, so it must start as null.', 'null marks "no node" at both ends of a doubly linked list.', 'Starting from null avoids a special case for the first node created.', 'Building any linked structure from scratch.'),
    N(at + 1, `Walks ${src} from the last value back to the first.`, 'Each new node goes in front, so building from the back leaves the first value at the head.', `i counts down from ${src}.length − 1 to 0; an empty array skips the loop.`, 'Building forwards also works but needs a tail pointer, as in the array-to-list problem.', 'Turning an array into a linked list.'),
    N(at + 2, `Creates a node for ${src}[i] whose next is the current head.`, 'The new node goes in front, so nothing is before it yet and the old list follows it.', 'prev starts as null because the new node is the first one for now.', 'Setting prev later, when a node is put in front, keeps every link correct at each step.', 'Pushing onto the front of a doubly linked list.'),
    N(at + 3, 'Checks whether there was already a first node.', 'The old first node must learn that something now stands before it.', 'head is null only before the very first node is created.', 'Skipping this check would read prev of null on the first value.', 'Keeping the back links of a doubly linked list right.'),
    N(at + 4, 'Points the old first node back at the new node.', 'In a doubly linked list each link goes both ways: new.next is the old head, so old head.prev is the new node.', 'Assigning prev on the node that head still refers to.', 'Forgetting this line leaves a list that works forwards but is broken backwards.', 'Inserting before any node of a doubly linked list.'),
    N(at + 6, 'Makes the new node the head.', 'It is now the first node, with nothing before it.', 'head refers to the new node from this point on.', 'Moving head last keeps the old head reachable for the line above.', 'Pushing onto the front of a list.'),
  ];
}

export const dbuildNotes = (at: number): LineNote[] => linkNotes(at, 'values', false);
export const drebuildNotes = (at: number): LineNote[] => linkNotes(at, 'arr', true);

export function dreadNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts a variable for the last node of the list.', 'The answer is read backwards from the last node along the prev links.', 'last stays null for an empty list.', 'Reading backwards checks that every prev link agrees with the next links.', 'Finding the tail of a doubly linked list without a tail pointer.'),
    N(at + 1, 'Walks forwards from head along the next links.', 'The last node can only be found by following next to the end.', 'cur moves along next pointers and stops at null.', 'A while loop with cur = cur.next inside does the same walk.', 'Any forward traversal of a list.'),
    N(at + 2, 'Remembers the node cur is standing on as the latest seen.', 'When the walk ends, last holds the final node of the list.', 'A plain assignment on each step; the final one wins.', 'Checking cur.next === null instead would need a special case for an empty list.', 'Tracking the last element seen during a walk.'),
    N(at + 4, 'Starts the output array that reports the final list.', 'The answer is the list values, head first.', 'An empty array literal; it stays empty for an empty list.', 'Returning plain values keeps the answer easy to compare and print.', 'Printing or checking any linked list.'),
    N(at + 5, 'Walks backwards from the last node along the prev links.', 'If any prev link is wrong, this walk visits the wrong nodes and the answer shows it.', 'cur moves along prev pointers and stops when it passes the head.', 'Reading forwards only would hide a broken prev link.', 'Backward traversal, which only a doubly linked list allows.'),
    N(at + 6, 'Adds the current node value to the output.', 'Every node met on the way back belongs to the list.', 'push appends, so out holds the values from tail to head.', 'unshift would give head-first order directly but costs O(n) per call.', 'Collecting values while walking.'),
    N(at + 8, 'Returns the values reversed into head-to-tail order.', 'The backward walk collected them from the tail, so one reverse puts the head first.', 'reverse() flips the array in place and returns it.', 'One O(n) reverse is cheaper than inserting at the front each time.', 'The end of every doubly linked list exercise here.'),
  ];
}

// ───────────────────────────── traces ─────────────────────────────

type Marks = Record<string, number | null>;

function traceLinks(t: Tracer, w: DWorld, values: ReadonlyArray<number>, at: number, base: number, fresh: boolean): void {
  w.head = null;
  t.emit(fresh ? 'reset' : 'start', at, fresh ? 'head is set to null; the old nodes are dropped and a fresh list is built.' : `head starts as null; ${S(values.length)} value(s) will be turned into nodes.`, w.viz({ head: null }), [['head', 'null']]);
  for (let i = values.length - 1; ; i--) {
    t.emit('check', at + 1, i >= 0 ? `i = ${S(i)}: the next value to build is ${S(values[i])}.` : 'i = -1: every value has its node, so building stops.', w.viz({ head: w.head }), [['i', i]]);
    if (i < 0) break;
    const id = base + i;
    const old = w.head;
    w.add(id, values[i] ?? 0, null, old);
    t.emit('create', at + 2, `New ${w.label(id)}: prev = null, next = ${w.label(old)}.`, w.viz({ head: w.head, node: id }), [['i', i], ['node', w.label(id)]]);
    t.emit('check', at + 3, old !== null ? `head is ${w.label(old)}, which must point back at the new node.` : 'head is null: this is the first node, nobody needs a back link.', w.viz({ head: w.head, node: id }), [['head', w.label(old)]]);
    if (old !== null) {
      const o = w.get(old);
      if (o !== undefined) o.prev = id;
      t.emit('link', at + 4, `${w.label(old)}.prev now points back at ${w.label(id)}.`, w.viz({ head: w.head, node: id }), [['head.prev', w.label(id)]]);
    }
    w.head = id;
    t.emit('head', at + 6, `${w.label(id)} becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
  }
}

/** DBUILD's steps; node ids are the array indices, so they display in list order. */
export function traceDBuild(t: Tracer, w: DWorld, values: ReadonlyArray<number>, at: number): void {
  traceLinks(t, w, values, at, 0, false);
}

/** DREBUILD's steps; fresh nodes get ids from `base` up so they never clash with the old ones. */
export function traceDRebuild(t: Tracer, w: DWorld, arr: ReadonlyArray<number>, at: number, base: number): void {
  traceLinks(t, w, arr, at, base, true);
}

/** COLLECT's steps (the ./kit.ts snippet) on a doubly linked list; returns the array of values. */
export function traceDCollect(t: Tracer, w: DWorld, at: number): number[] {
  const arr: number[] = [];
  t.emit('array', at, 'arr starts empty; the values will be copied into it.', w.viz({ head: w.head }), [['arr', []]]);
  for (let cur = w.head; ; cur = w.nextOf(cur)) {
    t.emit('check', at + 1, cur !== null ? `cur is ${w.label(cur)}, so there is a value to copy.` : 'cur is null: every value is now in arr.', w.viz({ cur }), [['cur', w.label(cur)]]);
    if (cur === null) break;
    arr.push(w.val(cur));
    t.emit('copy', at + 2, `Copy ${S(w.val(cur))} into arr, which is now [${arr.join(', ')}].`, w.viz({ cur }), [['arr', [...arr]]]);
  }
  return arr;
}

/** DREAD's steps; follows the real prev links, so a wrong prev gives a wrong answer. */
export function traceDRead(t: Tracer, w: DWorld, at: number, extra: Marks = {}): number[] {
  let last: number | null = null;
  t.emit('start', at, 'last starts as null; the forward walk will find the final node.', w.viz({ ...extra, head: w.head }), [['last', 'null']]);
  for (let cur = w.head, n = 0; n < 200; cur = w.nextOf(cur), n++) {
    t.emit('check', at + 1, cur !== null ? `cur is ${w.label(cur)}, still inside the list.` : `cur is null: the forward walk is over and last is ${w.label(last)}.`, w.viz({ cur, last }), [['cur', w.label(cur)]]);
    if (cur === null) break;
    last = cur;
    t.emit('last', at + 2, `last = ${w.label(cur)}.`, w.viz({ cur, last }), [['last', w.label(last)]]);
  }
  const out: number[] = [];
  t.emit('output', at + 4, 'out starts empty; the list is now read backwards along prev.', w.viz({ last }), [['out', []]]);
  for (let cur = last, n = 0; n < 200; cur = w.prevOf(cur), n++) {
    t.emit('check', at + 5, cur !== null ? `cur is ${w.label(cur)}, reached through the prev links.` : 'cur is null: the backward walk has passed the head.', w.viz({ cur }), [['cur', w.label(cur)]]);
    if (cur === null) break;
    out.push(w.val(cur));
    t.emit('read', at + 6, `Record ${S(w.val(cur))}; out (tail first) is now [${out.join(', ')}].`, w.viz({ cur }), [['out', [...out]]]);
  }
  out.reverse();
  t.emit('return', at + 8, out.length === 0 ? 'Return [] — the list is empty.' : `Reverse and return [${out.join(', ')}], the list from head to tail; next and prev agree.`, w.viz({ head: w.head }), [['answer', [...out]]]);
  return out;
}

/**
 * The array round-trip brute force for doubly linked lists: DBUILD (lines 2–9), COLLECT
 * (10–13), the problem's own `edit` lines (from line 14), DREBUILD, DREAD. `editSyntax` lists
 * the brace-only lines inside `edit`, counted from 0. `traceEdit` emits the edit's steps (its
 * first line is line 14) and returns the edited array.
 */
export function dllRoundTrip<I extends { readonly values: number[] }>(o: {
  readonly name: string;
  readonly idea: string;
  readonly params: string;
  readonly does: string;
  readonly takes?: string | undefined;
  readonly edit: string;
  readonly editSyntax: ReadonlyArray<number>;
  readonly editNotes: ReadonlyArray<LineNote>;
  readonly complexity: { readonly time: string; readonly space: string; readonly reason: string };
  readonly traceEdit: (input: I, t: Tracer, w: DWorld, arr: number[]) => number[];
}): Approach<I, number[]> {
  const e = o.edit.split('\n').length;
  return {
    key: 'brute',
    name: o.name,
    idea: o.idea,
    listing: solveFn(o.params, DBUILD, COLLECT, o.edit, DREBUILD, DREAD),
    syntaxLines: [7, 9, 13, ...o.editSyntax.map((k) => 14 + k), 19 + e, 21 + e, 25 + e, 29 + e, 31 + e],
    notes: [dllFnNote(o.does, o.takes), ...dbuildNotes(2), ...collectNotes(10), ...o.editNotes, ...drebuildNotes(14 + e), ...dreadNotes(22 + e)],
    complexity: o.complexity,
    run(input, t) {
      const w = new DWorld();
      traceDBuild(t, w, input.values, 2);
      const arr = traceDCollect(t, w, 10);
      const edited = o.traceEdit(input, t, w, arr);
      traceDRebuild(t, w, edited, 14 + e, input.values.length + 1);
      return traceDRead(t, w, 22 + e);
    },
  };
}
