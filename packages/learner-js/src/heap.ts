/**
 * Which linked-list and tree nodes the learner's program held, read from the live objects at each
 * step. Every node gets one id for the whole run (by object identity, not by value), so a picture
 * can follow it while its links change. Nothing is inferred: a link is what the field holds now.
 */

/** One node at one step. A link is another node's id, null, or -1 for "something that is not a drawn node". */
export interface HeapNode {
  readonly id: number;
  readonly val: number | string;
  readonly next?: number | null;
  readonly left?: number | null;
  readonly right?: number | null;
  /** A trie or n-ary node's children: the key or index each is held under, and its node id. */
  readonly kids?: ReadonlyArray<readonly [string, number]>;
  /** True when the node's own data marks the end of a word. */
  readonly end?: boolean;
}

export interface HeapSnapshot {
  /** Every node seen so far in this run, with the links it has at this step. */
  readonly nodes: ReadonlyArray<HeapNode>;
  /** Variables that hold a node: name, node id. */
  readonly refs: ReadonlyArray<readonly [string, number]>;
  /** Variables that hold a collection with nodes in it (a queue, a stack): name, node ids in order. */
  readonly groups: ReadonlyArray<readonly [string, ReadonlyArray<number>]>;
  /** True when there were more nodes than the limit, so some are not recorded. */
  readonly cut: boolean;
}

export const HEAP_LIMIT = 40;

const VALUE_KEYS = ['val', 'value', 'data', 'key'] as const;

/** An own data property's value; getters are never run, since reading must not execute learner code. */
const field = (o: object, k: string): { readonly value: unknown } | null => {
  const d = Object.getOwnPropertyDescriptor(o, k);
  return d !== undefined && 'value' in d ? { value: d.value as unknown } : null;
};

const isLink = (v: unknown): boolean => v === null || v === undefined || typeof v === 'object';

const CHILD_KEYS = ['children', 'next', 'child', 'kids', 'links'] as const;
/** Field names that say "a word ends here". */
const END_KEY = /^(?:is_?)?(?:end|word|leaf|terminal)(?:s|_?(?:of_?)?word)?$/i;
/** Keys a nested-dictionary trie uses for its end marker. */
const MARKERS = new Set(['#', '$', '*', 'end', 'isEnd', 'word', 'isWord']);

const isDictionary = (v: unknown): v is object => v !== null && typeof v === 'object' && (v instanceof Map || Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

/** The entries of a child container (array, Map or plain object), empty slots left out. Getters are not run. */
function entriesOf(v: unknown): Array<readonly [string, unknown]> | null {
  let all: Array<readonly [string, unknown]>;
  if (Array.isArray(v)) all = v.slice(0, 64).map((x, i) => [String(i), x as unknown] as const);
  else if (v instanceof Map) all = [...v].slice(0, 64).map(([k, x]) => [String(k), x as unknown] as const);
  else if (isDictionary(v)) all = Object.keys(v).slice(0, 64).map((k) => [k, field(v, k)?.value] as const);
  else return null;
  return all.filter(([, x]) => x !== null && x !== undefined);
}

/** A node whose children are held in a container field: `{ children: Map, end }`, `new Array(26)`. */
function containerShape(v: object): Shape | null {
  const hasEnd = Object.keys(v).some((k) => END_KEY.test(k));
  for (const key of CHILD_KEYS) {
    const held = field(v, key);
    if (held === null) continue;
    const kids = entriesOf(held.value);
    if (kids === null) continue;
    // Every child must be a node of the same kind; with no child yet, an end mark has to say what this is.
    const nodes = kids.every(([, x]) => x !== null && typeof x === 'object' && !Array.isArray(x) && field(x, key) !== null);
    if (nodes && (kids.length > 0 || hasEnd)) return { valueKey: '', links: [], kids: key };
  }
  return null;
}

/** Nested dictionaries keyed by single letters: `{ c: { a: { t: {}, '#': true } } }`. */
function dictionaryShape(v: object): Shape | null {
  if (!isDictionary(v)) return null;
  const all = entriesOf(v) ?? [];
  const lettered = (entries: ReadonlyArray<readonly [string, unknown]>) => entries.every(([k, x]) => (k.length === 1 && isDictionary(x)) || MARKERS.has(k));
  // The children have to be the same sort of thing: `{ a: { b: 2 } }` is a record, not a trie.
  return lettered(all) && all.some(([, x]) => isDictionary(x)) && all.every(([, x]) => !isDictionary(x) || lettered(entriesOf(x) ?? [])) ? DICTIONARY : null;
}

const DICTIONARY: Shape = { valueKey: '', links: [], kids: '' };

function shapeOf(v: unknown): Shape | null {
  if (v === null || typeof v !== 'object' || Array.isArray(v) || v instanceof Set) return null;
  const container = v instanceof Map ? null : containerShape(v);
  if (container !== null) return container;
  const dictionary = dictionaryShape(v);
  if (dictionary !== null) return dictionary;
  if (v instanceof Map) return null;
  const valueKey = VALUE_KEYS.find((k) => field(v, k) !== null);
  if (valueKey === undefined) return null;
  const left = field(v, 'left');
  const right = field(v, 'right');
  if (left !== null && right !== null && isLink(left.value) && isLink(right.value)) return { valueKey, links: ['left', 'right'] };
  const next = field(v, 'next');
  return next !== null && isLink(next.value) ? { valueKey, links: ['next'] } : null;
}

interface Shape {
  readonly valueKey: string;
  readonly links: ReadonlyArray<'next' | 'left' | 'right'>;
  /** The field holding the children; '' when the node is itself the dictionary of its children. */
  readonly kids?: string;
}

export class HeapRecorder {
  private readonly ids = new Map<object, number>();
  private readonly all: Array<{ readonly obj: object; readonly shape: Shape }> = [];
  private cut = false;
  private last: ReadonlyArray<HeapNode> = [];

  /** `known` is the shape a parent already says its child has: an empty dictionary says nothing alone. */
  private register(obj: unknown, known: Shape | null = null): number | null {
    if (obj === null || typeof obj !== 'object') return null;
    const had = this.ids.get(obj);
    if (had !== undefined) return had;
    const shape = known ?? shapeOf(obj);
    if (shape === null) return null;
    if (this.all.length >= HEAP_LIMIT) {
      this.cut = true;
      return null;
    }
    const id = this.all.length;
    this.ids.set(obj, id);
    this.all.push({ obj, shape });
    return id;
  }

  /** Node ids held directly or inside small collections and wrappers (a queue of nodes, `[node, depth]` pairs). */
  private inside(v: unknown, depth: number, out: number[], budget: { left: number }): void {
    if (v === null || typeof v !== 'object' || budget.left-- <= 0) return;
    const id = this.register(v);
    if (id !== null) {
      out.push(id);
      return;
    }
    if (depth >= 2) return;
    if (Array.isArray(v)) for (let i = 0; i < v.length && i < 100; i++) this.inside(v[i], depth + 1, out, budget);
    else if (v instanceof Map) for (const [k, x] of v) {
      this.inside(k, depth + 1, out, budget);
      this.inside(x, depth + 1, out, budget);
    }
    else if (v instanceof Set) for (const x of v) this.inside(x, depth + 1, out, budget);
    else for (const k of Object.keys(v).slice(0, 20)) this.inside(field(v, k)?.value, depth + 1, out, budget);
  }

  /** `node 7` when `v` is a node, for a call's arguments. */
  label(v: unknown): string | null {
    const id = this.register(v);
    const n = id === null ? undefined : this.all[id]!;
    // A trie node has no value to name it by, so a call shows it as the object it is.
    if (n === undefined || n.shape.kids !== undefined) return null;
    return `node ${String(this.valueOf(n))}`;
  }

  private childrenOf(n: { readonly obj: object; readonly shape: Shape }): { kids: ReadonlyArray<readonly [string, number]>; end: boolean } {
    const dictionary = n.shape.kids === '';
    const held = dictionary ? n.obj : field(n.obj, n.shape.kids!)?.value;
    const kids: Array<readonly [string, number]> = [];
    for (const [key, child] of entriesOf(held) ?? []) {
      if (dictionary && (key.length !== 1 || !isDictionary(child))) continue;
      const id = this.register(child, dictionary ? DICTIONARY : null);
      if (id !== null) kids.push([key, id]);
    }
    const end = dictionary
      ? (entriesOf(n.obj) ?? []).some(([k, x]) => MARKERS.has(k) && !isDictionary(x) && x !== false)
      : Object.keys(n.obj).some((k) => END_KEY.test(k) && Boolean(field(n.obj, k)?.value));
    return { kids, end };
  }

  private valueOf(n: { readonly obj: object; readonly shape: Shape }): number | string {
    const v = field(n.obj, n.shape.valueKey)?.value;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') return v.length > 8 ? `${v.slice(0, 7)}…` : v;
    return v === null || v === undefined || typeof v === 'boolean' || typeof v === 'bigint' ? String(v) : '…';
  }

  /** The state now. Returns undefined until the program has held a node. */
  capture(vars: ReadonlyArray<readonly [string, unknown]>): HeapSnapshot | undefined {
    const refs: Array<readonly [string, number]> = [];
    const groups: Array<readonly [string, ReadonlyArray<number>]> = [];
    const budget = { left: 1000 };
    for (const [name, v] of vars) {
      const direct = this.register(v);
      if (direct !== null) refs.push([name, direct]);
      else {
        const ids: number[] = [];
        this.inside(v, 0, ids, budget);
        if (ids.length > 0 && (Array.isArray(v) || v instanceof Set || v instanceof Map)) groups.push([name, ids]);
      }
    }
    if (this.all.length === 0) return undefined;
    const nodes: HeapNode[] = [];
    // The list grows while it is walked: following a link registers the node it leads to.
    for (let i = 0; i < this.all.length; i++) {
      const n = this.all[i]!;
      const node: { id: number; val: number | string; next?: number | null; left?: number | null; right?: number | null; kids?: ReadonlyArray<readonly [string, number]>; end?: boolean } = { id: i, val: n.shape.kids === undefined ? this.valueOf(n) : '' };
      if (n.shape.kids !== undefined) Object.assign(node, this.childrenOf(n));
      for (const k of n.shape.links) {
        const target = field(n.obj, k)?.value;
        node[k] = target === null || target === undefined ? null : (this.register(target) ?? -1);
      }
      nodes.push(node);
    }
    // Unchanged nodes are shared between steps, so a long run does not copy them thousands of times.
    const same = nodes.length === this.last.length && nodes.every((n, i) => {
      const p = this.last[i]!;
      return p.val === n.val && p.next === n.next && p.left === n.left && p.right === n.right && p.end === n.end && String(p.kids) === String(n.kids);
    });
    if (!same) this.last = Object.freeze(nodes.map((n) => Object.freeze(n)));
    return Object.freeze({ nodes: this.last, refs, groups, cut: this.cut });
  }
}
