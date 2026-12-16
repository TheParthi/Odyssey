import { seeded } from '../../inputs.js';
import type { AlgorithmDef } from '../../types.js';

type Def = AlgorithmDef<unknown, unknown>;

/**
 * A problem's `solve` signature in a typed language, inferred from the problem itself: the parsed
 * inputs of its examples and of generated inputs, and what its oracle returns for them. Nothing is
 * guessed: a value that does not fit the closed set below makes the problem untyped, with the
 * reason, and it stays JavaScript-only.
 *
 * The closed set:
 * - scalars: whole numbers (int, or long past 32 bits), decimals (Infinity and NaN included),
 *   booleans, strings;
 * - `opt`: a scalar that is sometimes null (or, in a record, sometimes missing);
 * - `list`: a list of any one type, nested to any depth;
 * - `record`: an object of named fields (a struct / class named after where it appears), or a
 *   positional row such as ["union", 0, 1] whose positions keep one type each (`tuple`);
 * - `tree`: a level-order list with nulls, in a tree problem, offered as a TreeNode — only when
 *   every sample reads back to the same list (the LeetCode level-order convention);
 * - `node`: an object graph (trees with ids or parent / random pointers, linked lists, n-ary
 *   trees), sent as a table of nodes so shared and cyclic pointers survive.
 * Only the fields the reference listing's `solve` destructures are parameters; fields it does not
 * read (pictures for the player, say) are not part of the problem's contract.
 */

export type Scalar = 'int' | 'long' | 'double' | 'bool' | 'string';

export interface RecordField {
  /** The key in the problem's data (or the position, for a tuple). */
  readonly key: string;
  /** The name in C++ and Java. */
  readonly name: string;
  readonly type: TypeNode;
  /** Missing in some values (rather than null): written back by leaving the key out. */
  readonly omittable: boolean;
}

export interface NodeField {
  readonly key: string;
  readonly name: string;
  /** `one`: a pointer to another node or null; `many`: a list of nodes; null: a plain value. */
  readonly pointer: 'one' | 'many' | null;
  /** The plain value's type, when `pointer` is null. */
  readonly type: TypeNode | null;
  readonly omittable: boolean;
}

export type TypeNode =
  | { readonly kind: 'scalar'; readonly of: Scalar }
  | { readonly kind: 'opt'; readonly of: Scalar }
  | { readonly kind: 'list'; readonly of: TypeNode }
  | { readonly kind: 'record'; readonly name: string; readonly tuple: boolean; readonly fields: ReadonlyArray<RecordField> }
  /** `node`: the node struct it is read into and written from, when the problem also has binary node objects. */
  | { readonly kind: 'tree'; readonly of: Scalar; readonly node?: string }
  | { readonly kind: 'node'; readonly name: string; readonly fields: ReadonlyArray<NodeField> }
  /** Any JSON value. Python only (a dict/list/str/number/bool/None); C++ and Java have no such type. */
  | { readonly kind: 'json' };

export interface Param {
  /** The field name as the problem gives it. */
  readonly field: string;
  /** The name used in C++ and Java: the field name, with `_` added when it is a keyword there. */
  readonly name: string;
  readonly type: TypeNode;
}

export interface Signature {
  /** In design mode, the constructor's parameters (every field but the op script). */
  readonly params: ReadonlyArray<Param>;
  /** In design mode, unused (each op has its own return type); kept as a plain int. */
  readonly returns: TypeNode;
  /** Present for a design-class problem: the learner writes a class, one method per op. */
  readonly design?: Design;
}

/**
 * Design mode (op scripts, as in LLD): one field is a script of calls — bare names
 * (`"next"`), rows with the name first (`["put", 1, "a"]`) or records with a name key
 * (`{ name: "push", x: 4 }`) — and the answer is one value per call. Each distinct name becomes a
 * method with its own argument and return types; a call whose answers are always null is void.
 * The harness builds `Solution` from the other fields, then makes the calls in order.
 */
export interface Design {
  readonly field: string;
  readonly form: 'bare' | 'tuple' | 'record';
  /** Where the name is: '0' for rows, the key for records, '' for bare names. */
  readonly nameKey: string;
  readonly ops: ReadonlyArray<DesignOp>;
  /**
   * The answer lists only the calls that return something (a void call adds nothing), instead of
   * one value per call with null for void ones.
   */
  readonly compact: boolean;
}

export interface DesignOp {
  /** The name as the script says it. */
  readonly op: string;
  /** The method name in C++ and Java. */
  readonly method: string;
  /** The arguments, in order (row position or record key; omittable ones are optional values). */
  readonly args: ReadonlyArray<RecordField>;
  /** Every key of the call in its original order (row positions as '0', '1', …), the name included. */
  readonly keys: ReadonlyArray<string>;
  /**
   * Filler: arguments that hold one same value in every sampled call of this op (e.g. the `x: 0`
   * a script gives `pop`). They are left out of the method and put back when the script is read.
   */
  readonly fixed: ReadonlyArray<{ readonly key: string; readonly value: string | number | boolean }>;
  /** null: void (the answer for this call is always null). */
  readonly returns: TypeNode | null;
}

export type SignatureResult = { readonly ok: true; readonly signature: Signature } | { readonly ok: false; readonly reason: string };

/** Words C++ or Java will not take as a name (plus names the harnesses use). */
export const RESERVED: ReadonlySet<string> = new Set(
  (
    'abstract alignas alignof and and_eq asm assert auto bitand bitor bool boolean break byte case catch char char8_t char16_t char32_t class compl concept const consteval constexpr constinit const_cast continue co_await co_return co_yield ' +
    'decltype default delete do double dynamic_cast else enum explicit export extends extern false final finally float for friend goto if implements import inline instanceof int interface long main mutable namespace native new noexcept not not_eq ' +
    'nullptr null operator or or_eq package permits private protected public record register reinterpret_cast requires return sealed short signed sizeof static static_assert static_cast strictfp struct super switch synchronized ' +
    'template this thread_local throw throws transient true try typedef typeid typename union unsigned using var virtual void volatile wchar_t while xor xor_eq yield in out solve std string lambda def pass with as from global nonlocal is del elif except raise None True False async await self vector optional List String Integer Long Double Boolean Object Main In'
  ).split(' '),
);

const ident = (k: string): string => (RESERVED.has(k) ? `${k}_` : k);

const INT_MAX = 2_147_483_647;
const POINTER_ONE = new Set(['left', 'right', 'next', 'prev', 'parent', 'random', 'child']);
const POINTER_MANY = new Set(['children', 'kids']);

/* ------------------------------------------------------------------ shapes (mergeable) */

type NumKind = 'int' | 'long' | 'double';
type Sh =
  | { t: 'never' }
  | { t: 'null' }
  | { t: 'num'; s: NumKind }
  | { t: 'bool' }
  | { t: 'str' }
  | { t: 'opt'; of: Sh }
  | { t: 'list'; of: Sh; min: number; max: number }
  | { t: 'tup'; pos: Sh[]; min: number }
  | { t: 'obj'; keys: Map<string, Sh>; count: number; present: Map<string, number> }
  | { t: 'node'; keys: Map<string, Sh>; count: number; present: Map<string, number>; ptr: Map<string, 'one' | 'many'> }
  | { t: 'bad'; why: string };

const BAD = (why: string): Sh => ({ t: 'bad', why });

function describe(s: Sh): string {
  switch (s.t) {
    case 'num':
      return s.s;
    case 'str':
      return 'string';
    case 'bool':
      return 'bool';
    case 'null':
      return 'null';
    case 'list':
      return 'a list';
    case 'tup':
      return 'a row';
    case 'obj':
      return 'a record';
    case 'node':
      return 'a node';
    default:
      return s.t;
  }
}

const isScalarSh = (s: Sh): boolean => s.t === 'num' || s.t === 'bool' || s.t === 'str';

/** The shape of one value. Node objects are walked as a graph (with a visited set). */
function shapeOf(v: unknown, depth = 0): Sh {
  if (depth > 40) return BAD('nested deeper than 40 levels');
  if (v === null || v === undefined) return { t: 'null' };
  if (typeof v === 'boolean') return { t: 'bool' };
  if (typeof v === 'string') return { t: 'str' };
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || !Number.isInteger(v)) return { t: 'num', s: 'double' };
    if (Math.abs(v) > INT_MAX) return Number.isSafeInteger(v) ? { t: 'num', s: 'long' } : BAD('a whole number past 2^53');
    return { t: 'num', s: 'int' };
  }
  if (Array.isArray(v)) {
    let of: Sh = { t: 'never' };
    for (const x of v) {
      of = merge(of, shapeOf(x, depth + 1));
      if (of.t === 'bad') break;
    }
    if (of.t !== 'bad') return { t: 'list', of, min: v.length, max: v.length };
    // Not one type: a positional row, if every position keeps one type.
    const pos = v.map((x) => shapeOf(x, depth + 1));
    const bad = pos.find((p) => p.t === 'bad');
    return bad ?? { t: 'tup', pos, min: v.length };
  }
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (Object.keys(o).some((k) => (POINTER_ONE.has(k) && (o[k] === null || (typeof o[k] === 'object' && !Array.isArray(o[k])))) || (POINTER_MANY.has(k) && Array.isArray(o[k]) && (o[k] as unknown[]).length > 0 && (o[k] as unknown[]).every((x) => x !== null && typeof x === 'object' && !Array.isArray(x))))) {
      return nodeShape(o);
    }
    const keys = new Map<string, Sh>();
    const present = new Map<string, number>();
    for (const [k, x] of Object.entries(o)) {
      keys.set(k, shapeOf(x, depth + 1));
      present.set(k, 1);
    }
    return { t: 'obj', keys, count: 1, present };
  }
  return BAD(`a ${typeof v}`);
}

/** Every node reachable from `root`, merged into one node shape. */
function nodeShape(root: Record<string, unknown>): Sh {
  const seen = new Set<object>();
  const stack: Record<string, unknown>[] = [root];
  let acc: Sh | null = null;
  while (stack.length > 0) {
    const n = stack.pop();
    if (n === undefined || seen.has(n)) continue;
    seen.add(n);
    const keys = new Map<string, Sh>();
    const present = new Map<string, number>();
    const ptr = new Map<string, 'one' | 'many'>();
    for (const [k, x] of Object.entries(n)) {
      present.set(k, 1);
      if (POINTER_ONE.has(k) && (x === null || (typeof x === 'object' && !Array.isArray(x)))) {
        ptr.set(k, 'one');
        if (x !== null) stack.push(x as Record<string, unknown>);
      } else if (POINTER_MANY.has(k) && Array.isArray(x) && x.every((c) => c !== null && typeof c === 'object' && !Array.isArray(c))) {
        ptr.set(k, 'many');
        for (const c of x) if (c !== null && typeof c === 'object') stack.push(c as Record<string, unknown>);
      } else keys.set(k, shapeOf(x, 1));
    }
    const one: Sh = { t: 'node', keys, count: 1, present, ptr };
    acc = acc === null ? one : merge(acc, one);
    if (acc.t === 'bad') return acc;
  }
  return acc ?? BAD('an empty node');
}

function mergeKeyed(a: Extract<Sh, { t: 'obj' | 'node' }>, b: Extract<Sh, { t: 'obj' | 'node' }>): Sh {
  const keys = new Map(a.keys);
  for (const [k, s] of b.keys) {
    const m = keys.has(k) ? merge(keys.get(k) ?? { t: 'never' }, s) : s;
    if (m.t === 'bad') return BAD(`field "${k}" is ${m.why}`);
    keys.set(k, m);
  }
  const present = new Map(a.present);
  for (const [k, c] of b.present) present.set(k, (present.get(k) ?? 0) + c);
  if (a.t === 'node' && b.t === 'node') {
    const ptr = new Map(a.ptr);
    for (const [k, p] of b.ptr) {
      if (ptr.has(k) && ptr.get(k) !== p) return BAD(`pointer "${k}" is sometimes one node, sometimes a list`);
      ptr.set(k, p);
    }
    for (const k of ptr.keys()) if (keys.has(k)) return BAD(`"${k}" is sometimes a pointer, sometimes a value`);
    return { t: 'node', keys, count: a.count + b.count, present, ptr };
  }
  return { t: 'obj', keys, count: a.count + b.count, present };
}

function merge(a: Sh, b: Sh): Sh {
  if (a.t === 'bad') return a;
  if (b.t === 'bad') return b;
  if (a.t === 'never') return b;
  if (b.t === 'never') return a;
  if (a.t === 'null' && b.t === 'null') return a;
  if (a.t === 'null' || b.t === 'null') {
    const other = a.t === 'null' ? b : a;
    if (other.t === 'opt' || other.t === 'node') return other;
    if (isScalarSh(other)) return { t: 'opt', of: other };
    return BAD(`sometimes null, sometimes ${describe(other)}`);
  }
  if (a.t === 'opt' || b.t === 'opt') {
    const x = a.t === 'opt' ? a.of : a;
    const y = b.t === 'opt' ? b.of : b;
    const m = merge(x, y);
    if (m.t === 'bad') return m;
    if (!isScalarSh(m)) return BAD(`sometimes null, sometimes ${describe(m)}`);
    return { t: 'opt', of: m };
  }
  if (a.t === 'num' && b.t === 'num') {
    const rank = { int: 0, long: 1, double: 2 } as const;
    return rank[a.s] >= rank[b.s] ? a : b;
  }
  if (a.t === b.t && (a.t === 'bool' || a.t === 'str')) return a;
  if (a.t === 'list' && b.t === 'list') {
    const of = merge(a.of, b.of);
    if (of.t !== 'bad') return { t: 'list', of, min: Math.min(a.min, b.min), max: Math.max(a.max, b.max) };
    return merge(toTup(a), toTup(b));
  }
  if ((a.t === 'list' || a.t === 'tup') && (b.t === 'list' || b.t === 'tup')) {
    const x = toTup(a);
    const y = toTup(b);
    if (x.t !== 'tup' || y.t !== 'tup') return x.t === 'bad' ? x : y;
    const n = Math.max(x.pos.length, y.pos.length);
    const pos: Sh[] = [];
    for (let i = 0; i < n; i++) {
      const m = merge(x.pos[i] ?? { t: 'never' }, y.pos[i] ?? { t: 'never' });
      if (m.t === 'bad') return BAD(`a row whose position ${String(i + 1)} is ${m.why}`);
      pos.push(m);
    }
    return { t: 'tup', pos, min: Math.min(x.min, y.min) };
  }
  if ((a.t === 'obj' && b.t === 'obj') || (a.t === 'node' && b.t === 'node')) return mergeKeyed(a, b);
  if ((a.t === 'node' && b.t === 'obj') || (a.t === 'obj' && b.t === 'node')) {
    // A lone leaf ({val, children: []} or {val, next: null}) has no pointer evidence of its own:
    // it is a node when its would-be pointers are empty.
    const n = a.t === 'node' ? a : (b as Extract<Sh, { t: 'node' }>);
    const o = a.t === 'obj' ? a : (b as Extract<Sh, { t: 'obj' }>);
    const keys = new Map(o.keys);
    const ptr = new Map<string, 'one' | 'many'>();
    for (const [k, p] of n.ptr) {
      const v = keys.get(k);
      if (v === undefined) continue;
      if (!(v.t === 'null' || (v.t === 'list' && v.of.t === 'never'))) return BAD(`mixed ${describe(a)} and ${describe(b)}`);
      keys.delete(k);
      ptr.set(k, p);
    }
    return mergeKeyed(n, { t: 'node', keys, count: o.count, present: o.present, ptr });
  }
  return BAD(`mixed ${describe(a)} and ${describe(b)}`);
}

function toTup(s: Sh): Sh {
  if (s.t === 'tup') return s;
  if (s.t !== 'list') return BAD(`mixed ${describe(s)} and a row`);
  return { t: 'tup', pos: Array.from({ length: s.max }, () => s.of), min: s.min };
}

/* ------------------------------------------------------------------ shapes → types */

const pascal = (s: string): string => s.replace(/(^|[^A-Za-z0-9])([A-Za-z0-9])/g, (_m, _p, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, '');
function singular(key: string): string {
  const p = pascal(key);
  if (/ies$/.test(p)) return `${p.slice(0, -3)}y`;
  if (/(ss|us)$/.test(p)) return p;
  if (/s$/.test(p) && p.length > 2) return p.slice(0, -1);
  return p;
}

class Namer {
  private readonly used = new Set<string>(['Main', 'In', 'Solution', 'Odyssey', 'Types']);
  /** Node types by their fields: two parameters holding the same kind of node (p and q in one tree) share one type, so one table. */
  readonly nodes = new Map<string, TypeNode>();
  name(base: string): string {
    let b = base === '' || /^[0-9]/.test(base) ? `Rec${base}` : base;
    if (RESERVED.has(b)) b = `${b}Rec`;
    let n = b;
    for (let k = 2; this.used.has(n); k++) n = `${b}${String(k)}`;
    this.used.add(n);
    return n;
  }
}

function scalarOf(s: Sh): Scalar | null {
  if (s.t === 'num') return s.s;
  if (s.t === 'bool') return 'bool';
  if (s.t === 'str') return 'string';
  return null;
}

function toType(s: Sh, where: string, base: string, namer: Namer): TypeNode | string {
  switch (s.t) {
    case 'bad':
      return `${where} is ${s.why}`;
    case 'never':
      return `${where} is always empty, so its type is unknown`;
    case 'null':
      return `${where} is always null`;
    case 'num':
    case 'bool':
    case 'str':
      return { kind: 'scalar', of: scalarOf(s) ?? 'int' };
    case 'opt': {
      const of = scalarOf(s.of);
      return of === null ? `${where} is a nullable ${describe(s.of)}` : { kind: 'opt', of };
    }
    case 'list': {
      const of = toType(s.of, `${where}'s items`, base, namer);
      return typeof of === 'string' ? of : { kind: 'list', of };
    }
    case 'tup': {
      const name = namer.name(singular(base));
      const fields: RecordField[] = [];
      for (let i = 0; i < s.pos.length; i++) {
        const p = s.pos[i] ?? { t: 'never' };
        const omittable = i >= s.min;
        let t: TypeNode | string;
        if (omittable && p.t !== 'opt' && scalarOf(p) !== null) t = { kind: 'opt', of: scalarOf(p) ?? 'int' };
        else if (omittable && p.t !== 'opt') return `${where} has rows whose optional position ${String(i + 1)} is ${describe(p)}`;
        else t = toType(p, `${where} (position ${String(i + 1)})`, `${base}${String(i)}`, namer);
        if (typeof t === 'string') return t;
        const label = i === 0 && t.kind === 'scalar' && t.of === 'string' ? 'op' : `a${String(i)}`;
        fields.push({ key: String(i), name: label, type: t, omittable });
      }
      return { kind: 'record', name, tuple: true, fields };
    }
    case 'obj': {
      const name = namer.name(singular(base));
      const fields: RecordField[] = [];
      for (const [k, v] of s.keys) {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) return `${where} has a key "${k}" that is not a usable name`;
        const omittable = (s.present.get(k) ?? 0) < s.count;
        let t: TypeNode | string;
        if (omittable && v.t !== 'opt' && scalarOf(v) !== null) t = { kind: 'opt', of: scalarOf(v) ?? 'int' };
        else if (omittable && v.t !== 'opt') return `${where} has a key "${k}" that is sometimes missing and is ${describe(v)}`;
        else t = toType(v, `${where}'s "${k}"`, k, namer);
        if (typeof t === 'string') return t;
        fields.push({ key: k, name: ident(k), type: t, omittable });
      }
      return { kind: 'record', name, tuple: false, fields };
    }
    case 'node': {
      const kinds = [...s.ptr.keys()];
      const base0 = kinds.includes('left') || kinds.includes('right') ? 'TreeNode' : kinds.includes('next') || kinds.includes('prev') ? 'ListNode' : 'Node';
      const fields: NodeField[] = [];
      const order = new Set<string>([...s.present.keys()]);
      for (const k of order) {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) return `${where} has a key "${k}" that is not a usable name`;
        const omittable = (s.present.get(k) ?? 0) < s.count;
        const p = s.ptr.get(k);
        if (p !== undefined) {
          fields.push({ key: k, name: ident(k), pointer: p, type: null, omittable });
          continue;
        }
        const v = s.keys.get(k) ?? { t: 'never' };
        let t: TypeNode | string;
        if (omittable && v.t !== 'opt' && scalarOf(v) !== null) t = { kind: 'opt', of: scalarOf(v) ?? 'int' };
        else if (omittable && v.t !== 'opt') return `${where} has a node key "${k}" that is sometimes missing and is ${describe(v)}`;
        else t = toType(v, `${where}'s node "${k}"`, k, namer);
        if (typeof t === 'string') return t;
        if (t.kind === 'node') return `${where} has a node key "${k}" holding another kind of node`;
        fields.push({ key: k, name: ident(k), pointer: null, type: t, omittable });
      }
      const same = JSON.stringify([base0, fields]);
      const seen = namer.nodes.get(same);
      if (seen !== undefined) return seen;
      const node: TypeNode = { kind: 'node', name: namer.name(base0), fields };
      namer.nodes.set(same, node);
      return node;
    }
  }
}

/* ------------------------------------------------------------------ level-order trees */

/** LeetCode level order → children. Returns null when the list does not describe a tree that way. */
export function levelOrderBack(list: ReadonlyArray<unknown>): unknown[] | null {
  // Build with the LeetCode convention, then serialize again; the input is canonical iff it reads back the same.
  type N = { v: unknown; l: N | null; r: N | null };
  if (list.length === 0) return [];
  if (list[0] === null) return null;
  const root: N = { v: list[0], l: null, r: null };
  const q: N[] = [root];
  let i = 1;
  for (let h = 0; h < q.length && i < list.length; h++) {
    const n = q[h];
    if (n === undefined) break;
    for (const side of ['l', 'r'] as const) {
      if (i >= list.length) break;
      const x = list[i++];
      if (x !== null) {
        const c: N = { v: x, l: null, r: null };
        n[side] = c;
        q.push(c);
      }
    }
  }
  if (i < list.length) return null;
  const out: unknown[] = [];
  const bfs: (N | null)[] = [root];
  for (let h = 0; h < bfs.length; h++) {
    const n = bfs[h] ?? null;
    if (n === null) {
      out.push(null);
      continue;
    }
    out.push(n.v);
    bfs.push(n.l, n.r);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}


/**
 * A list of nullable ints is only read back as a BINARY tree when the problem means a binary tree.
 * An n-ary problem serializes its tree level by level with a null after each node's children
 * (move-sub-tree-of-n-ary-tree: `0, null, 1, 2, null, 3, 4, null, 5`), and that happens to read
 * back as a binary level order too — so round-tripping alone would hand the learner a TreeNode with
 * left and right, which cannot hold a node's third child. Such a problem keeps the plain list type.
 */
// The word must stand alone: "binary" ends in those same letters.
const meansBinaryTree = (def: Def): boolean => !/(^|[^a-z])n-?ary([^a-z]|$)/i.test(`${def.id} ${def.title}`);

const readsBack = (v: unknown): boolean => Array.isArray(v) && JSON.stringify(levelOrderBack(v)) === JSON.stringify(v);

/* ------------------------------------------------------------------ the signature */

/** The fields the reference listing's solve destructures, in the problem's field order; null when it does not destructure. */
export function listingFields(listing: string): string[] | null {
  const m = /function\s+solve\s*\(\s*\{([^}]*)\}\s*\)/.exec(listing);
  if (m === null) return null;
  return (m[1] ?? '')
    .split(',')
    .map((x) => x.trim().split(/[:=\s]/)[0] ?? '')
    .filter((x) => x !== '');
}

/** How many generated inputs, beside the examples, the inference reads, per seed. */
export const SIGNATURE_SAMPLES = 40;

/**
 * The seeds the inference generates inputs with. The first is the judge's own default seed, so a
 * value the judge will test is a value the inference has seen: that is what decides `int` against
 * `long`, and a width inferred from a luckier sample would make the starter overflow on a hidden
 * test (road-reparation: an MST total of 2 235 830 258 does not fit an int). The others widen the
 * net, because one seed's 40 inputs are not the whole answer space.
 */
const SIGNATURE_SEEDS = [0x5eed, 0x51a7, 0x3c7b] as const;

export function signatureOf(def: Def): SignatureResult {
  const plain = plainSignatureOf(def);
  if (plain.ok) return plain;
  const design = designSignatureOf(def);
  return design.ok ? design : plain;
}

function samplesOf(def: Def): { inputs: Record<string, unknown>[]; wide: Record<string, unknown>[] } {
  const inputs: Record<string, unknown>[] = [];
  for (const e of def.examples) {
    const p = def.parse(e.raw);
    if (p.ok) inputs.push(p.input as Record<string, unknown>);
  }
  const sample = (seed: number, into: Record<string, unknown>[]): void => {
    const rand = seeded(seed);
    for (let k = 0; k < SIGNATURE_SAMPLES; k++) {
      const p = def.parse(def.generate(rand));
      if (p.ok) into.push(p.input as Record<string, unknown>);
    }
  };
  // The SHAPE of every field is decided from these inputs alone. Widening the net here would be
  // wrong: a rule such as "every sample reads back as a level-order tree" gets harder to satisfy
  // with every extra input, so more samples would quietly turn tree problems into plain lists.
  sample(0x51a7 + def.id.length * 31, inputs);
  // These are only read for how BIG the numbers get (int against long). The first seed is the
  // judge's own (judgeTests), so a value the judge will test is a value the width has allowed for.
  const wide: Record<string, unknown>[] = [];
  sample(0x5eed + def.id.length * 7919, wide);
  sample(0x3c7b + def.id.length * 31, wide);
  return { inputs, wide };
}

const INT_LIMIT = 2147483647;

/** The widest number in a value, or 0. */
function biggest(v: unknown, depth = 0): number {
  if (depth > 12) return 0;
  if (typeof v === 'number') return Number.isFinite(v) && Number.isInteger(v) ? Math.abs(v) : 0;
  if (Array.isArray(v)) return v.reduce<number>((m, x) => Math.max(m, biggest(x, depth + 1)), 0);
  if (v !== null && typeof v === 'object') return Object.values(v).reduce<number>((m, x) => Math.max(m, biggest(x, depth + 1)), 0);
  return 0;
}

/** Turns every int in a type into a long: the values seen do not fit 32 bits. */
function widened(t: TypeNode): TypeNode {
  switch (t.kind) {
    case 'scalar': return t.of === 'int' ? { kind: 'scalar', of: 'long' } : t;
    case 'opt': return t.of === 'int' ? { kind: 'opt', of: 'long' } : t;
    case 'list': return { kind: 'list', of: widened(t.of) };
    case 'tree': return t.of === 'int' ? { ...t, of: 'long' } : t;
    case 'record': return { ...t, fields: t.fields.map((f) => ({ ...f, type: widened(f.type) })) };
    default: return t;
  }
}

/** Method names Java will not take in a class (Object's final methods) or that name the class. */
const NOT_A_METHOD = new Set(['wait', 'notify', 'notifyAll', 'getClass', 'Solution', 'main']);
const NAME_KEYS = ['name', 'op', 'type', 'cmd', 'action', 'method'];

function designSignatureOf(def: Def): SignatureResult {
  const { inputs } = samplesOf(def);
  const first = inputs[0];
  if (first === undefined || first === null || typeof first !== 'object' || Array.isArray(first)) return { ok: false, reason: 'no input' };
  const all = Object.keys(first);
  const used = listingFields(def.listing);
  const fields = used === null ? all : all.filter((f) => used.includes(f));
  const formOf = (v: unknown): { form: Design['form']; nameKey: string } | null => {
    if (typeof v === 'string') return { form: 'bare', nameKey: '' };
    if (Array.isArray(v) && typeof v[0] === 'string') return { form: 'tuple', nameKey: '0' };
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      const k = NAME_KEYS.find((n) => typeof (v as Record<string, unknown>)[n] === 'string');
      if (k !== undefined) return { form: 'record', nameKey: k };
    }
    return null;
  };
  const scriptField = fields.filter((f) => {
    let form: string | null = null;
    return inputs.every((x) => {
      const v = x[f];
      if (!Array.isArray(v)) return false;
      return v.every((c) => {
        const g = formOf(c);
        if (g === null) return false;
        const key = `${g.form}:${g.nameKey}`;
        form ??= key;
        return form === key;
      });
    }) && inputs.some((x) => (x[f] as unknown[]).length > 0);
  });
  if (scriptField.length !== 1) return { ok: false, reason: 'no single op script' };
  const field = scriptField[0] ?? '';
  const outputs: unknown[] = [];
  for (const x of inputs) {
    let o: unknown;
    try {
      o = def.oracle(structuredClone(x));
    } catch {
      return { ok: false, reason: 'the oracle threw' };
    }
    if (!Array.isArray(o)) return { ok: false, reason: 'the answer is not a list' };
    outputs.push(o);
  }
  const sample = (inputs.find((x) => (x[field] as unknown[]).length > 0)?.[field] as unknown[])[0];
  const { form, nameKey } = formOf(sample) ?? { form: 'bare' as const, nameKey: '' };
  const nameOf = (c: unknown): string => (form === 'bare' ? (c as string) : form === 'tuple' ? ((c as unknown[])[0] as string) : ((c as Record<string, unknown>)[nameKey] as string));
  const scripts = inputs.map((x) => (x[field] as unknown[]).map(nameOf));
  const names = [...new Set(scripts.flat())];
  // Which calls answer: all of them (one value per call), or the one set of names whose calls
  // match the answer's length in every sample (a compact answer).
  let answering: Set<string> | null = null;
  let compact = false;
  if (outputs.every((o, n) => (o as unknown[]).length === scripts[n]?.length)) answering = new Set(names);
  else if (names.length <= 12) {
    const fits: Set<string>[] = [];
    for (let m = 1; m < 1 << names.length; m++) {
      const set = new Set(names.filter((_, i) => (m & (1 << i)) !== 0));
      if (outputs.every((o, n) => (o as unknown[]).length === (scripts[n] ?? []).filter((c) => set.has(c)).length)) fits.push(set);
    }
    if (fits.length === 1) {
      answering = fits[0] ?? null;
      compact = true;
    } else if (fits.length > 1) return { ok: false, reason: 'which calls give an answer is ambiguous from the samples' };
  }
  if (answering === null) return { ok: false, reason: 'the answer is not one value per call' };
  const callSh = new Map<string, Sh>();
  const seenArgs = new Map<string, { calls: number; vals: Map<string, Set<string>> }>();
  const answerSh = new Map<string, Sh>();
  inputs.forEach((x, n) => {
    let at = 0;
    (x[field] as unknown[]).forEach((c, i) => {
      const op = nameOf(c);
      const seen = seenArgs.get(op) ?? { calls: 0, vals: new Map<string, Set<string>>() };
      seen.calls++;
      if (form !== 'bare') for (const [k, v] of Object.entries(c as object)) if (k !== nameKey) seen.vals.set(k, (seen.vals.get(k) ?? new Set()).add(JSON.stringify(v)));
      seenArgs.set(op, seen);
      callSh.set(op, merge(callSh.get(op) ?? { t: 'never' }, form === 'tuple' ? toTup(shapeOf(c)) : shapeOf(c)));
      const ans = compact ? (answering?.has(op) === true ? (outputs[n] as unknown[])[at++] : null) : (outputs[n] as unknown[])[i];
      answerSh.set(op, merge(answerSh.get(op) ?? { t: 'never' }, shapeOf(ans)));
    });
  });
  const namer = new Namer();
  const params: Param[] = [];
  const treeFamily = def.family === 'tree' && meansBinaryTree(def);
  for (const f of fields) {
    if (f === field) continue;
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(f)) return { ok: false, reason: `field "${f}" is not a usable name` };
    let sh: Sh = { t: 'never' };
    for (const x of inputs) sh = merge(sh, shapeOf(x[f]));
    let t = toType(sh, `field "${f}"`, f, namer);
    if (typeof t === 'string') return { ok: false, reason: t };
    if (treeFamily && t.kind === 'list' && t.of.kind === 'opt' && inputs.every((x) => readsBack(x[f]))) t = { kind: 'tree', of: t.of.of };
    params.push({ field: f, name: ident(f), type: t });
  }
  const ops: DesignOp[] = [];
  const methods = new Set<string>();
  const plain = (t: TypeNode): boolean => (t.kind === 'list' ? plain(t.of) : t.kind === 'record' ? t.fields.every((x) => plain(x.type)) : t.kind !== 'node' && t.kind !== 'tree');
  for (const [op, sh] of callSh) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(op)) return { ok: false, reason: `the call "${op}" is not a usable method name` };
    const method = NOT_A_METHOD.has(op) ? `${op}_` : ident(op);
    if (methods.has(method)) return { ok: false, reason: `two calls share the method name ${method}` };
    methods.add(method);
    let args: RecordField[] = [];
    let keys: string[] = [];
    const fixed: Array<{ key: string; value: string | number | boolean }> = [];
    if (form !== 'bare') {
      const rec = toType(sh, `the call "${op}"`, `${op}Call`, namer);
      if (typeof rec === 'string') return { ok: false, reason: rec };
      if (rec.kind !== 'record') return { ok: false, reason: `the call "${op}" is not a row or record` };
      keys = rec.fields.map((x) => x.key);
      const seen = seenArgs.get(op);
      for (const x of rec.fields) {
        if (x.key === nameKey || x.omittable || seen === undefined || seen.calls < 5) continue;
        const vs = seen.vals.get(x.key);
        const only = vs?.size === 1 ? (JSON.parse([...vs][0] ?? 'null') as unknown) : undefined;
        if (typeof only === 'string' || typeof only === 'number' || typeof only === 'boolean') fixed.push({ key: x.key, value: only });
      }
      args = rec.fields.filter((x) => x.key !== nameKey && !fixed.some((f) => f.key === x.key)).map((x, i) => (form === 'tuple' ? { ...x, name: `a${String(i + 1)}` } : x));
      if (form === 'record' && rec.fields.find((x) => x.key === nameKey)?.omittable === true) return { ok: false, reason: `the call "${op}" sometimes has no name` };
    }
    const ash = answerSh.get(op) ?? { t: 'never' };
    let returns: TypeNode | null = null;
    if (compact && answering.has(op) && (ash.t === 'null' || ash.t === 'never')) return { ok: false, reason: `the call "${op}" answers, but always with null` };
    if (ash.t !== 'null' && ash.t !== 'never') {
      const r = toType(ash, `the answer to "${op}"`, `${op}Result`, namer);
      if (typeof r === 'string') return { ok: false, reason: r };
      returns = r;
    }
    if (!args.every((a) => plain(a.type)) || (returns !== null && !plain(returns))) return { ok: false, reason: `the call "${op}" passes or returns tree or node values` };
    ops.push({ op, method, args, keys, fixed, returns });
  }
  if (ops.length === 0) return { ok: false, reason: 'the op script is always empty' };
  return { ok: true, signature: { params, returns: { kind: 'scalar', of: 'int' }, design: { field, form, nameKey, ops, compact } } };
}

function plainSignatureOf(def: Def): SignatureResult {
  const { inputs, wide } = samplesOf(def);
  const first = inputs[0];
  if (first === undefined) return { ok: false, reason: 'no input parses' };
  if (first === null || typeof first !== 'object' || Array.isArray(first)) return { ok: false, reason: 'the input is not a set of named fields' };
  const all = Object.keys(first);
  const used = listingFields(def.listing);
  const fields = used === null ? all : all.filter((f) => used.includes(f));
  if (used !== null && used.some((f) => !all.includes(f))) return { ok: false, reason: 'the reference solution reads a field the input does not have' };
  const shapes = new Map<string, Sh>();
  let out: Sh = { t: 'never' };
  const outputs: unknown[] = [];
  for (const x of inputs) {
    const keys = Object.keys(x);
    if (keys.length !== all.length || keys.some((k, i) => k !== all[i])) return { ok: false, reason: 'the input fields differ between inputs' };
    for (const f of fields) shapes.set(f, merge(shapes.get(f) ?? { t: 'never' }, shapeOf(x[f])));
    let o: unknown;
    try {
      o = def.oracle(structuredClone(x));
    } catch (e) {
      return { ok: false, reason: `the oracle threw: ${e instanceof Error ? e.message : String(e)}` };
    }
    outputs.push(o);
    out = merge(out, shapeOf(o));
  }
  const namer = new Namer();
  const treeFamily = def.family === 'tree' && meansBinaryTree(def);
  const params: Param[] = [];
  for (const f of fields) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(f)) return { ok: false, reason: `field "${f}" is not a usable name` };
    const sh = shapes.get(f) ?? { t: 'never' };
    let t = toType(sh, `field "${f}"`, f, namer);
    if (typeof t === 'string') return { ok: false, reason: t };
    if (treeFamily && t.kind === 'list' && t.of.kind === 'opt' && inputs.every((x) => readsBack(x[f]))) t = { kind: 'tree', of: t.of.of };
    params.push({ field: f, name: ident(f), type: t });
  }
  let returns = toType(out, 'the answer', 'result', namer);
  if (typeof returns === 'string') return { ok: false, reason: returns };
  const says = `${def.teaching?.outputFormat ?? ''}`.toLowerCase();
  if (treeFamily && returns.kind === 'list' && returns.of.kind === 'opt' && /level|tree/.test(says) && outputs.every(readsBack)) returns = { kind: 'tree', of: returns.of.of };
  let sig: Signature = { params, returns };
  const binary = namedTypes(sig).find((t) => t.kind === 'node' && t.name === 'TreeNode');
  if (usesTree(sig) !== null && binary !== undefined) {
    // One TreeNode for both: the level-order lists are read into and written from the node struct.
    const ok = binary.kind === 'node' && ['val', 'left', 'right'].every((k) => binary.fields.some((f) => f.key === k)) && binary.fields.some((f) => f.key === 'val' && f.type?.kind === 'scalar');
    if (!ok) return { ok: false, reason: 'it mixes a level-order tree with node objects that are not val/left/right' };
    const valType = binary.kind === 'node' ? binary.fields.find((f) => f.key === 'val')?.type : undefined;
    const tie = (t: TypeNode): TypeNode => (t.kind === 'tree' ? (valType?.kind === 'scalar' && valType.of === t.of ? { kind: 'tree', of: t.of, node: 'TreeNode' } : t) : t.kind === 'list' ? { kind: 'list', of: tie(t.of) } : t);
    sig = { params: params.map((p) => ({ ...p, type: tie(p.type) })), returns: tie(returns) };
    const untied = (t: TypeNode): boolean => (t.kind === 'tree' ? t.node === undefined : t.kind === 'list' ? untied(t.of) : false);
    if (sig.params.some((p) => untied(p.type)) || untied(sig.returns)) return { ok: false, reason: 'it mixes a level-order tree with node objects of another value type' };
  }
  // Does the answer stay inside 32 bits? The samples above are one generator seed; these are the
  // judge's seed and one more, so a hidden test cannot be the first to overflow the declared type.
  // (road-reparation: MST totals reach 2 235 830 258, which an int returns as -2 059 137 038.)
  let worst = outputs.reduce<number>((m, o) => Math.max(m, biggest(o)), 0);
  for (const x of wide) {
    try {
      worst = Math.max(worst, biggest(def.oracle(structuredClone(x))));
    } catch {
      // An input this oracle rejects says nothing about the width.
    }
  }
  if (worst > INT_LIMIT) sig = { ...sig, returns: widened(sig.returns) };
  return { ok: true, signature: sig };
}

/** Every named type in a signature (records and nodes), each once, inner ones first. */
export function namedTypes(sig: Signature): ReadonlyArray<Extract<TypeNode, { kind: 'record' | 'node' }>> {
  const out: Extract<TypeNode, { kind: 'record' | 'node' }>[] = [];
  const seen = new Set<string>();
  const visit = (t: TypeNode): void => {
    if (t.kind === 'list') visit(t.of);
    else if (t.kind === 'record') {
      for (const f of t.fields) visit(f.type);
      if (!seen.has(t.name)) {
        seen.add(t.name);
        out.push(t);
      }
    } else if (t.kind === 'node') {
      for (const f of t.fields) if (f.type !== null) visit(f.type);
      if (!seen.has(t.name)) {
        seen.add(t.name);
        out.push(t);
      }
    }
  };
  for (const p of sig.params) visit(p.type);
  visit(sig.returns);
  for (const o of sig.design?.ops ?? []) {
    for (const a of o.args) visit(a.type);
    if (o.returns !== null) visit(o.returns);
  }
  return out;
}

/** True when a type contains a level-order tree. */
export const usesTree = (sig: Signature): Scalar | null => {
  let found: Scalar | null = null;
  const visit = (t: TypeNode): void => {
    if (t.kind === 'tree') found = t.of;
    else if (t.kind === 'list') visit(t.of);
    else if (t.kind === 'record') for (const f of t.fields) visit(f.type);
  };
  for (const p of sig.params) visit(p.type);
  visit(sig.returns);
  return found;
};

/** Exactly equal as JSON data: plain objects, arrays, finite numbers, strings, booleans, null. */
function sameJson(a: unknown, b: unknown): boolean {
  if (a === null || typeof a !== 'object') return Object.is(a, b) && (typeof a !== 'number' || Number.isFinite(a)) && a !== undefined;
  if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === (b as unknown[]).length && a.every((x, i) => sameJson(x, (b as unknown[])[i]));
  if (Object.getPrototypeOf(a) !== Object.prototype) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && sameJson((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/**
 * Python only: when no C++/Java types fit (arbitrary JSON objects), Python can still take the
 * fields as plain JSON values (dict, list, str, int/float, bool, None) and return one. Offered
 * only when every sampled input field and answer survives JSON exactly (no cycles, no Infinity).
 */
export function jsonSignatureOf(def: Def): SignatureResult {
  const { inputs } = samplesOf(def);
  const first = inputs[0];
  if (first === undefined || first === null || typeof first !== 'object' || Array.isArray(first)) return { ok: false, reason: 'the input is not a set of named fields' };
  const all = Object.keys(first);
  const used = listingFields(def.listing);
  const fields = used === null ? all : all.filter((f) => used.includes(f));
  for (const f of fields) if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(f)) return { ok: false, reason: `field "${f}" is not a usable name` };
  for (const x of inputs) {
    for (const f of fields) {
      let back: unknown;
      try {
        back = JSON.parse(JSON.stringify(x[f]) ?? 'undefined');
      } catch {
        return { ok: false, reason: `field "${f}" is not plain JSON (it links back to itself)` };
      }
      if (!sameJson(x[f], back)) return { ok: false, reason: `field "${f}" is not plain JSON` };
    }
    let o: unknown;
    try {
      o = def.oracle(structuredClone(x));
      if (!sameJson(o, JSON.parse(JSON.stringify(o) ?? 'undefined'))) return { ok: false, reason: 'the answer is not plain JSON' };
    } catch {
      return { ok: false, reason: 'the answer is not plain JSON' };
    }
  }
  return { ok: true, signature: { params: fields.map((f) => ({ field: f, name: ident(f), type: { kind: 'json' } })), returns: { kind: 'json' } } };
}
