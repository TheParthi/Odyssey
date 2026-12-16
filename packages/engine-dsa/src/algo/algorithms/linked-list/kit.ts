import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { Approach, LineNote, Parsed, Viz } from '../../types.js';
import { N } from '../maths/kit.js';

export { N, credit } from '../maths/kit.js';

/**
 * Shared helpers for the Odyssey Sheet's linked-list problems (positions 191 onwards).
 *
 * The convention every linked-list problem here follows:
 *
 * - **Input is a plain array** of values, head first (`{ values }`, plus any other fields). The
 *   listing itself builds real nodes `{ val, next }` from it with the four BUILD lines, so the
 *   learner sees where the list comes from and the code on screen is complete and runnable.
 * - **Output is a plain array** of the resulting list's values, head first (`[]` for an empty
 *   list), read back with the READ lines. The oracle therefore compares plain arrays.
 * - **The traced run** keeps a `World`: every node ever created, numbered by id, with `next` as
 *   an id. `World.viz(marks)` draws it with the existing `list` picture; nodes cut out of the list
 *   stay in the picture and are drawn detached.
 * - Standard snippets and their line notes: `BUILD` / `buildNotes` (make the list), `COLLECT` /
 *   `collectNotes` (copy the values into an array, used by the array round-trip brute forces),
 *   `REBUILD` / `rebuildNotes` (make a fresh list from that array), `READ` / `readNotes` (read
 *   the answer back). Each snippet's lines are indented for the body of `solve`; each note
 *   builder takes the line number the snippet starts on. The matching `trace*` functions emit
 *   the same lines' steps.
 *
 * Line counts: BUILD 4 (last is `}`), COLLECT 4 (last is `}`), REBUILD 4 (last is `}`),
 * READ 5 (fourth is `}`).
 */

const S = String;

/** One node as the traced run keeps it: `next` is another node's id. */
export interface LNode {
  readonly id: number;
  value: number;
  next: number | null;
}

/** Every node created during one run, and where the list starts. */
export class World {
  readonly nodes: LNode[] = [];
  head: number | null = null;

  add(id: number, value: number, next: number | null): LNode {
    const node = { id, value, next };
    this.nodes.push(node);
    return node;
  }

  get(id: number | null): LNode | undefined {
    return id === null ? undefined : this.nodes.find((n) => n.id === id);
  }

  /** Value of a node, or 0 when it does not exist (never happens on a valid run). */
  val(id: number | null): number {
    return this.get(id)?.value ?? 0;
  }

  nextOf(id: number | null): number | null {
    return this.get(id)?.next ?? null;
  }

  /** The values reachable from `head`, in order (capped, so a bad link cannot loop forever). */
  values(): number[] {
    const out: number[] = [];
    for (let id = this.head; id !== null && out.length < 200; id = this.nextOf(id)) out.push(this.val(id));
    return out;
  }

  /** `node 7 (#2)` or `null`, for explanations and variables. */
  label(id: number | null): string {
    return id === null ? 'null' : `node ${S(this.val(id))} (#${S(id)})`;
  }

  viz(marks: Record<string, number | null> = {}): Viz {
    return { kind: 'list', nodes: this.nodes.map((n) => ({ ...n })), head: this.head, marks: { ...marks } };
  }
}

/** A list written as text: `3 → 5 → null`, or `empty list`. */
export const fmtList = (o: ReadonlyArray<number>): string => (o.length === 0 ? 'empty list' : `${o.join(' → ')} → null`);

// ───────────────────────────── input ─────────────────────────────

export const VALUES_HINT = 'Node values from head to tail, 0 to 100, commas between. Up to 10.';

/** The `values` field: min..10 nodes, each 0..100 (the TUF range). */
export function parseValues(raw: Readonly<Record<string, string>>, min: number): Parsed<number[]> {
  return intList(raw['values'], 'values', { min, max: 10, lo: 0, hi: 100 });
}

/** A second whole-number field, e.g. `x` or `k`. */
export function parseNumber(raw: Readonly<Record<string, string>>, field: string, lo: number, hi: number): Parsed<number> {
  return intValue(raw[field], field, lo, hi);
}

export { err, randInt };

/** Random node values for generators; sometimes a small range so repeats appear. */
export function genValues(rand: () => number, min: number, max = 10): number[] {
  const n = randInt(rand, min, max);
  const hi = rand() < 0.4 ? 5 : 100;
  return Array.from({ length: n }, () => randInt(rand, 0, hi));
}

// ───────────────────────────── snippets ─────────────────────────────

/** Builds `head` from `values` (4 lines, the last a brace). */
export const BUILD = `  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = { val: values[i], next: head };
  }`;

/** Copies the list's values into `arr` (4 lines, the last a brace). */
export const COLLECT = `  const arr = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    arr.push(cur.val);
  }`;

/** Builds a fresh list from `arr` into `head` (4 lines, the last a brace). */
export const REBUILD = `  head = null;
  for (let i = arr.length - 1; i >= 0; i--) {
    head = { val: arr[i], next: head };
  }`;

/** Reads the answer back as an array and returns it (5 lines, the fourth a brace). */
export const READ = `  const out = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    out.push(cur.val);
  }
  return out;`;

/** Wraps body lines in the solve function. */
export function solveFn(params: string, ...parts: string[]): string {
  return `function solve({ ${params} }) {\n${parts.join('\n')}\n}`;
}

// ───────────────────────────── notes ─────────────────────────────

/** Line 1 of every listing here. */
export function fnNote(does: string, takes = 'values'): LineNote {
  return N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input; the values arrive as a plain array.',
    `The input object is destructured into ${takes}; the list itself is built from the values inside solve.`,
    'Taking an array and building the nodes in the listing keeps the whole program visible and runnable.',
    'Every linked-list exercise here starts from the same few lines that build the list.',
  );
}

export function buildNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts the list as empty: head points at nothing yet.', 'Nodes are added in front of head one by one, so it must start as null.', 'null is the usual marker for "no node" at the end of a list.', 'Starting from null avoids a special case for the first node created.', 'Building any linked structure from scratch.'),
    N(at + 1, 'Walks the values from the last one back to the first.', 'Each new node goes in front, so building from the back leaves the first value at the head.', 'i counts down from values.length − 1 to 0; an empty array skips the loop.', 'Building forwards also works but needs a tail pointer to append at the end.', 'Turning an array into a linked list.'),
    N(at + 2, 'Creates a node for values[i] in front of the current head.', 'The new node points at the list built so far and becomes its new first node.', 'An object literal { val, next } is the node; head then refers to it.', 'A class ListNode would work the same; a plain object is enough here.', 'Pushing onto the front of a list or a stack.'),
  ];
}

export function collectNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts an empty array that will hold the list values.', 'The brute force edits an array instead of moving pointers.', 'An array literal that grows as the walk proceeds.', 'This extra array is exactly the O(n) memory the pointer version avoids.', 'Converting a linked list to an array for easy editing.'),
    N(at + 1, 'Walks the list from head to the end, one node at a time.', 'Every value must be copied before the array can be edited.', 'cur follows next pointers and the loop stops when cur becomes null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
    N(at + 2, 'Copies the current node value onto the end of the array.', 'The array keeps the values in list order, head first.', 'push appends, so arr[0] is the head value.', 'Nothing simpler copies one value per node.', 'Collecting values from any sequence.'),
  ];
}

export function rebuildNotes(at: number): LineNote[] {
  return [
    N(at, 'Throws away the old head so a fresh list can be built.', 'The answer list is rebuilt from the edited array, node by node.', 'Setting head to null; the old nodes are simply no longer used.', 'Rebuilding costs O(n) time and n new nodes, which the pointer edit avoids.', 'Array round-trips on linked data.'),
    N(at + 1, 'Walks the edited array from its last value back to the first.', 'Each new node goes in front, so the first value ends up at the head.', 'i counts down from arr.length − 1 to 0; an empty array skips the loop.', 'Building forwards would need a separate tail pointer.', 'Turning an array into a linked list.'),
    N(at + 2, 'Creates a fresh node for arr[i] in front of the new head.', 'Each node points at the part already rebuilt behind it.', 'An object literal { val, next }; head then refers to it.', 'Reusing the old nodes would be the in-place approach instead.', 'Pushing onto the front of a list.'),
  ];
}

export function readNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts the output array that reports the final list.', 'The answer is given as the list values in order, head first.', 'An empty array literal; it stays empty for an empty list.', 'Returning plain values keeps the answer easy to compare and print.', 'Printing or checking any linked list.'),
    N(at + 1, 'Walks the resulting list from head until it runs out.', 'Every node still linked from head belongs to the answer.', 'cur moves along next pointers and stops at null.', 'A while loop with cur = cur.next inside does the same walk.', 'Any traversal of a singly linked list.'),
    N(at + 2, 'Adds the current node value to the output.', 'The output must list the nodes in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
    N(at + 4, 'Returns the values of the final list.', 'The walk has reached null, so every node has been recorded.', 'An empty list gives an empty array.', 'Returning head itself would need the tests to walk it again.', 'The end of every list exercise here.'),
  ];
}

// ───────────────────────────── traces ─────────────────────────────

type Marks = Record<string, number | null>;
type Vars = ReadonlyArray<readonly [string, unknown]>;

/** BUILD's steps; node ids are the array indices, so they display in list order. */
export function traceBuild(t: Tracer, w: World, values: ReadonlyArray<number>, at: number): void {
  w.head = null;
  t.emit('start', at, `head starts as null; ${S(values.length)} value(s) will be turned into nodes.`, w.viz(), [['head', 'null']]);
  for (let i = values.length - 1; ; i--) {
    t.emit('check', at + 1, i >= 0 ? `i = ${S(i)}: the next value to build is ${S(values[i])}.` : 'i = -1: every value has its node, so building stops.', w.viz({ head: w.head }), [['i', i]]);
    if (i < 0) break;
    w.add(i, values[i] ?? 0, w.head);
    w.head = i;
    t.emit('create', at + 2, `New ${w.label(i)} points at ${w.label(w.nextOf(i))} and becomes the head.`, w.viz({ head: w.head }), [['i', i], ['head', w.label(w.head)]]);
  }
}

/** COLLECT's steps; returns the array of values. */
export function traceCollect(t: Tracer, w: World, at: number, extra: Marks = {}): number[] {
  const arr: number[] = [];
  t.emit('array', at, 'arr starts empty; the values will be copied into it.', w.viz(extra), [['arr', []]]);
  for (let cur = w.head; ; cur = w.nextOf(cur)) {
    t.emit('check', at + 1, cur !== null ? `cur is ${w.label(cur)}, so there is a value to copy.` : 'cur is null: every value is now in arr.', w.viz({ ...extra, cur }), [['cur', w.label(cur)]]);
    if (cur === null) break;
    arr.push(w.val(cur));
    t.emit('copy', at + 2, `Copy ${S(w.val(cur))} into arr, which is now [${arr.join(', ')}].`, w.viz({ ...extra, cur }), [['arr', [...arr]]]);
  }
  return arr;
}

/** REBUILD's steps; fresh nodes get ids from `base` up so they never clash with the old ones. */
export function traceRebuild(t: Tracer, w: World, arr: ReadonlyArray<number>, at: number, base: number): void {
  w.head = null;
  t.emit('reset', at, 'head is set to null; the old nodes are dropped and a fresh list is built.', w.viz({ head: null }), [['head', 'null']]);
  for (let i = arr.length - 1; ; i--) {
    t.emit('check', at + 1, i >= 0 ? `i = ${S(i)}: rebuild a node for ${S(arr[i])}.` : 'i = -1: the fresh list is complete.', w.viz({ head: w.head }), [['i', i]]);
    if (i < 0) break;
    w.add(base + i, arr[i] ?? 0, w.head);
    w.head = base + i;
    t.emit('create', at + 2, `Fresh ${w.label(w.head)} goes in front and becomes the head.`, w.viz({ head: w.head }), [['i', i], ['head', w.label(w.head)]]);
  }
}

/**
 * The array round-trip brute force shared by the simple edit problems: BUILD (lines 2–5),
 * COLLECT (6–9), the problem's own `edit` lines (from line 10), REBUILD, READ. `editSyntax` lists
 * the brace-only lines inside `edit`, counted from 0. `traceEdit` emits the edit's steps (its
 * first line is line 10) and returns the edited array.
 */
export function arrayRoundTrip<I extends { readonly values: number[] }>(o: {
  readonly name: string;
  readonly idea: string;
  readonly params: string;
  readonly does: string;
  readonly takes?: string | undefined;
  readonly edit: string;
  readonly editSyntax: ReadonlyArray<number>;
  readonly editNotes: ReadonlyArray<LineNote>;
  readonly complexity: { readonly time: string; readonly space: string; readonly reason: string };
  readonly traceEdit: (input: I, t: Tracer, w: World, arr: number[]) => number[];
}): Approach<I, number[]> {
  const e = o.edit.split('\n').length;
  return {
    key: 'brute',
    name: o.name,
    idea: o.idea,
    listing: solveFn(o.params, BUILD, COLLECT, o.edit, REBUILD, READ),
    syntaxLines: [5, 9, ...o.editSyntax.map((k) => 10 + k), 13 + e, 17 + e, 19 + e],
    notes: [fnNote(o.does, o.takes), ...buildNotes(2), ...collectNotes(6), ...o.editNotes, ...rebuildNotes(10 + e), ...readNotes(14 + e)],
    complexity: o.complexity,
    run(input, t) {
      const w = new World();
      traceBuild(t, w, input.values, 2);
      const arr = traceCollect(t, w, 6);
      const edited = o.traceEdit(input, t, w, arr);
      traceRebuild(t, w, edited, 10 + e, input.values.length + 1);
      return traceRead(t, w, 14 + e);
    },
  };
}

/** READ's steps; returns the output array. */
export function traceRead(t: Tracer, w: World, at: number, vars: Vars = []): number[] {
  const out: number[] = [];
  t.emit('output', at, 'out starts empty; the final list is read into it.', w.viz({ head: w.head }), [...vars, ['out', []]]);
  for (let cur = w.head; ; cur = w.nextOf(cur)) {
    t.emit('check', at + 1, cur !== null ? `cur is ${w.label(cur)}, still inside the list.` : 'cur is null: the end of the list is reached.', w.viz({ cur }), [['cur', w.label(cur)]]);
    if (cur === null) break;
    out.push(w.val(cur));
    t.emit('read', at + 2, `Record ${S(w.val(cur))}; out is now [${out.join(', ')}].`, w.viz({ cur }), [['out', [...out]]]);
  }
  t.emit('return', at + 4, out.length === 0 ? 'Return [] — the list is empty.' : `Return [${out.join(', ')}], the list from head to tail.`, w.viz({ head: w.head }), [['answer', [...out]]]);
  return out;
}
