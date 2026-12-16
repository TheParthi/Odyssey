import type { CallStackView, Viz } from '../types.js';
import { dataPictures, type ProblemShape } from './learner-data.js';
import type { ShownValue } from './trace-learner.js';

/**
 * Pictures of a learner's own run, in the same `Viz` kinds the reference solutions use.
 *
 * Everything drawn comes from what the run recorded: node identities and links from the recorder's
 * heap, graph edges from the values of the learner's variables, frames from the calls that really
 * happened. Nothing is taken from the reference solution or the problem's input. When a structure
 * cannot be read from the recording, the functions return null and the caller keeps its plain view.
 */

/** learner-js's `HeapSnapshot`, restated: engine-dsa does not depend on the recorder. */
export interface RecordedHeap {
  readonly nodes: ReadonlyArray<{
    readonly id: number;
    readonly val: number | string;
    readonly next?: number | null;
    readonly left?: number | null;
    readonly right?: number | null;
    /** A trie (or n-ary) node's children: the key or index each is held under, and its node id. */
    readonly kids?: ReadonlyArray<readonly [string, number]>;
    /** Set when the node's own data marks the end of a word. */
    readonly end?: boolean;
  }>;
  readonly refs: ReadonlyArray<readonly [string, number]>;
  readonly groups: ReadonlyArray<readonly [string, ReadonlyArray<number>]>;
  readonly cut: boolean;
}

export interface PictureStep {
  /** 1-based line about to run, when the recorder gives it. */
  readonly line?: number;
  readonly vars: ReadonlyArray<readonly [string, ShownValue]>;
  readonly heap?: RecordedHeap;
}

/** The most graph nodes drawn on the circle. */
export const GRAPH_NODES_SHOWN = 16;

type Marks = Record<string, number | null>;

const isNull = (s: ShownValue): boolean => s.kind === 'primitive' && s.text === 'null';

/** A trie from the recorded children: each node placed under the first parent that reaches it. */
function trieViz(heap: RecordedHeap, marks: Marks, letterBase: number | null): Viz {
  const nodes = heap.nodes.filter((n) => n.kids !== undefined);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const pointed = new Set(nodes.flatMap((n) => (n.kids ?? []).map(([, id]) => id)));
  const label = (key: string): string => (letterBase !== null && /^\d+$/.test(key) && Number(key) < 26 ? String.fromCharCode(letterBase + Number(key)) : key);
  const placed = new Map<number, { readonly parent: number | null; readonly ch: string }>();
  // Roots first; a ring with no root (a link back up) is started at its first node.
  for (const start of [...nodes.filter((n) => !pointed.has(n.id)), ...nodes]) {
    if (placed.has(start.id)) continue;
    placed.set(start.id, { parent: null, ch: '' });
    const queue = [start];
    for (const n of queue) {
      for (const [key, id] of n.kids ?? []) {
        const child = byId.get(id);
        if (child === undefined || placed.has(id)) continue;
        placed.set(id, { parent: n.id, ch: label(key) });
        queue.push(child);
      }
    }
  }
  return {
    kind: 'trie',
    nodes: nodes.map((n) => ({ id: n.id, ...placed.get(n.id)!, end: n.end === true ? 1 : 0, prefix: 0 })),
    path: [],
    word: '',
    at: null,
    answers: [],
    learner: { marks: Object.fromEntries(Object.entries(marks).flatMap(([k, v]) => (v === null ? [] : [[k, v] as const]))), cut: heap.cut },
  };
}

/** How the code turns a letter into a child index (`c - 'a'`), so index 17 can be written as `r`. */
function letterBase(source: string): number | null {
  const m = /-\s*(?:'([aA])'|"([aA])"|(97|65)\b|ord\(\s*['"]([aA])['"]\s*\)|['"]([aA])['"]\.charCodeAt)/.exec(source);
  if (m === null) return null;
  const letter = m[1] ?? m[2] ?? m[4] ?? m[5];
  return letter === undefined ? Number(m[3]) : letter.charCodeAt(0);
}

/** The linked list or tree at one step. `pointers` are the names that held a node at some point in the run. */
export function heapViz(step: PictureStep, pointers: ReadonlySet<string>, letters: number | null = null): Viz | null {
  const heap = step.heap;
  if (heap === undefined || heap.nodes.length === 0) return null;
  if (heap.nodes.some((n) => n.kids !== undefined)) {
    const marks: Marks = Object.fromEntries(heap.refs);
    return trieViz(heap, marks, letters);
  }
  const tree = heap.nodes.some((n) => n.left !== undefined);
  const nodes = heap.nodes.filter((n) => (tree ? n.left !== undefined : n.next !== undefined));
  const drawn = new Set(nodes.map((n) => n.id));
  const link = (t: number | null | undefined): number | null => (t === null || t === undefined ? null : drawn.has(t) ? t : -1);
  const refs = new Map(heap.refs.filter(([, id]) => drawn.has(id)));
  // In the order the variables were recorded, so the innermost one comes last.
  const marks: Marks = {};
  for (const [name, value] of step.vars) {
    const id = refs.get(name);
    if (id !== undefined) marks[name] = id;
    else if (pointers.has(name) && isNull(value)) marks[name] = null;
  }
  // A Python `return` step records the nodes but no variable table: its names still label them.
  for (const [name, id] of refs) marks[name] ??= id;
  if (!tree) {
    return {
      kind: 'list',
      nodes: nodes.map((n) => ({ id: n.id, value: n.val, next: link(n.next) })),
      head: marks['head'] ?? null,
      marks,
      learner: { noHead: !('head' in marks), cut: heap.cut },
    };
  }
  const shown = nodes.map((n) => ({ id: n.id, value: n.val, left: link(n.left) === -1 ? null : link(n.left), right: link(n.right) === -1 ? null : link(n.right) }));
  const children = new Set(shown.flatMap((n) => [n.left, n.right]));
  return {
    kind: 'tree',
    nodes: shown,
    root: shown.find((n) => !children.has(n.id))?.id ?? shown[0]?.id ?? null,
    current: null,
    visited: [],
    queue: [],
    output: [],
    learner: { marks, groups: heap.groups.map(([k, ids]) => [k, ids.filter((i) => drawn.has(i))] as const).filter(([, ids]) => ids.length > 0), cut: heap.cut },
  };
}

/* ------------------------------------------------------------------ graphs */

const ADJACENCY = /^(adj|adjacency|adj_?list|adjacency_?list|graph|g|neighbou?rs)$/i;
const EDGE_LIST = /^(edges|roads|connections|flights|times)$/i;
const NODE_COUNT = /^(n|v|num_?courses|num_?nodes|vertices)$/i;
const DISTANCE = /^(dist|distance|distances)$/i;
const SETTLED = /^(visited|vis|done|seen|settled)$/i;

const intOf = (s: ShownValue | undefined): number | null => (s?.kind === 'primitive' && /^-?\d+$/.test(s.text) ? Number(s.text) : null);

/** A list, a set, or a map keyed 0..k-1: the items in order. Null for anything else or anything cut short. */
function itemsOf(s: ShownValue | undefined): ReadonlyArray<ShownValue> | null {
  if (s === undefined) return null;
  if (s.kind === 'array') return s.more > 0 ? null : s.items;
  if (s.kind !== 'object' || s.more > 0) return null;
  if (s.className === 'Set') return s.entries.map(([, v]) => v);
  if (s.className !== null && s.className !== 'Map' && s.className !== 'Object') return null;
  const byKey = new Map(s.entries);
  const out: ShownValue[] = [];
  for (let i = 0; i < byKey.size; i++) {
    const v = byKey.get(String(i));
    if (v === undefined) return null;
    out.push(v);
  }
  return out;
}

interface Edges {
  readonly from: string;
  readonly n: number;
  readonly edges: ReadonlyArray<{ readonly u: number; readonly v: number; readonly w: number | null }>;
  readonly directed: boolean;
}

/** Neighbour lists (`[[1, 2], [0]]`, or with weights `[[[1, 4]], …]`). A 0/1 square matrix is ambiguous and refused. */
function fromAdjacency(from: string, value: ShownValue): Edges | null {
  const rows = itemsOf(value)?.map(itemsOf);
  if (rows === undefined || rows.length === 0 || rows.some((r) => r === null)) return null;
  const n = rows.length;
  if (n > 1 && rows.every((r) => r!.length === n && r!.every((x) => intOf(x) === 0 || intOf(x) === 1))) return null;
  const inRange = (x: number | null): x is number => x !== null && x >= 0 && x < n;
  const all: Array<{ u: number; v: number; w: number | null }> = [];
  for (const [u, row] of rows.entries()) {
    for (const x of row!) {
      const pair = x.kind === 'array' ? x.items : null;
      const v = pair === null ? intOf(x) : pair.length === 2 ? intOf(pair[0]) : null;
      if (!inRange(v)) return null;
      const w = pair === null ? null : intOf(pair[1]);
      all.push({ u, v, w });
    }
  }
  const directed = all.some((e) => !all.some((f) => f.u === e.v && f.v === e.u && f.w === e.w));
  return { from, n, edges: directed ? all : all.filter((e) => e.u <= e.v), directed };
}

/** `[[u, v], …]` or `[[u, v, w], …]`, with the node count taken from the learner's own `n`. */
function fromEdgeList(from: string, value: ShownValue, n: number): Edges | null {
  const rows = itemsOf(value);
  if (rows === null) return null;
  const edges: Array<{ u: number; v: number; w: number | null }> = [];
  for (const row of rows) {
    const r = itemsOf(row);
    if (r === null || r.length < 2 || r.length > 3) return null;
    const u = intOf(r[0]);
    const v = intOf(r[1]);
    if (u === null || v === null || u < 0 || u >= n || v < 0 || v >= n) return null;
    edges.push({ u, v, w: r.length === 3 ? intOf(r[2]) : null });
  }
  // The list alone does not say whether its edges are one-way, so no direction is drawn.
  return { from, n, edges, directed: false };
}

/** `g[r][c] == 1`, `g[r][c] = 2`: the code reads and writes squares, so this is a board, not neighbour lists. */
function isBoard(source: string, name: string): boolean {
  return new RegExp(`\\b${name}\\s*\\[[^\\[\\]]+\\]\\s*\\[[^\\[\\]]+\\]\\s*(?:[=!]==?|=(?!=)|[<>])`).test(source);
}

function edgesAt(source: string, vars: ReadonlyMap<string, ShownValue>): Edges | null {
  for (const [name, value] of vars) {
    if (!ADJACENCY.test(name) || isBoard(source, name)) continue;
    const g = fromAdjacency(name, value);
    if (g !== null) return g;
  }
  const n = [...vars].map(([k, v]) => (NODE_COUNT.test(k) ? intOf(v) : null)).find((x) => x !== null && x > 0);
  if (n === undefined || n === null) return null;
  for (const [name, value] of vars) {
    if (!EDGE_LIST.test(name)) continue;
    const g = fromEdgeList(name, value, n);
    if (g !== null) return g;
  }
  return null;
}

/** Variable names the source writes as a position in `array`: `array[u]`, `array.get(u)`. */
function subscripts(source: string, array: string): string[] {
  const re = new RegExp(`\\b${array}\\s*(?:\\[\\s*|\\.\\s*(?:get|at)\\s*\\(\\s*)([A-Za-z_]\\w*)\\s*[\\])]`, 'g');
  return [...source.matchAll(re)].map((m) => m[1] ?? '');
}

/** The graph at one step, or null. `lengths` is each array's length when the run first showed it. */
function graphViz(source: string, step: PictureStep, lengths: ReadonlyMap<string, number>): Viz | null {
  const vars = new Map(step.vars);
  const g = edgesAt(source, vars);
  if (g === null) return null;
  const shown = Math.min(g.n, GRAPH_NODES_SHOWN);
  // A whole number is a node only if the code uses it as a position in something kept per node
  // (the neighbour lists, or an array that was n long from the start: dist, visited). A counter
  // that happens to be in range is not drawn as one.
  const perNode = new Set([g.from, ...[...lengths].filter(([, len]) => len === g.n && g.n > 1).map(([k]) => k)]);
  if (EDGE_LIST.test(g.from)) perNode.delete(g.from);
  const used = new Set([...perNode].flatMap((a) => subscripts(source, a)));
  const marks: Record<string, number> = {};
  for (const [name, value] of step.vars) {
    const x = intOf(value);
    if (used.has(name) && x !== null && x >= 0 && x < shown) marks[name] = x;
  }
  let column: { name: string; values: string[] } | null = null;
  let settled: number[] = [];
  for (const [name, value] of step.vars) {
    const items = itemsOf(value);
    if (items === null || items.length !== g.n) continue;
    if (column === null && DISTANCE.test(name)) column = { name, values: items.slice(0, shown).map((x) => (x.kind === 'primitive' ? (x.text === 'Infinity' ? '∞' : x.text) : '…')) };
    const flags = items.map((x) => (x.kind === 'primitive' ? x.text : ''));
    if (SETTLED.test(name) && flags.every((t) => t === 'true' || t === 'false' || t === '0' || t === '1')) settled = flags.flatMap((t, i) => ((t === 'true' || t === '1') && i < shown ? [i] : []));
  }
  return {
    kind: 'graph',
    n: shown,
    edges: g.edges.filter((e) => e.u < shown && e.v < shown).map((e) => ({ u: e.u, v: e.v, w: e.w ?? NaN })),
    directed: g.directed,
    current: null,
    settled,
    frontier: [],
    frontierLabel: '',
    dist: new Array<number | null>(shown).fill(null),
    edge: null,
    treeEdges: [],
    learner: { from: g.from, marks, column, total: g.n },
  };
}

/**
 * The linked picture with the step's other data beside it: the queue of a graph walk, the answer
 * being collected from a tree. What the linked picture already shows is not shown twice.
 */
function beside(main: Viz | null, plain: Viz | null): Viz | null {
  if (main === null || plain?.kind !== 'data') return main ?? plain;
  const shown = new Set<string>(main.kind === 'graph' && main.learner !== undefined ? [main.learner.from, ...(main.learner.column === null ? [] : [main.learner.column.name])] : []);
  const panels = plain.panels.filter((p) => p.type !== 'bits' && !shown.has(p.name) && !(main.kind === 'graph' && (ADJACENCY.test(p.name) || EDGE_LIST.test(p.name) || SETTLED.test(p.name))));
  return { kind: 'data', panels: [{ type: 'picture', name: main.kind, viz: main, changed: [] }, ...panels], hidden: plain.hidden };
}

/** One picture per step: the learner's list or tree, else their graph, else their data, else null (keep the plain view). */
export function structurePictures(source: string, steps: ReadonlyArray<PictureStep>, shape?: ProblemShape, opts: { readonly together?: boolean } = {}): Array<Viz | null> {
  const pointers = new Set<string>();
  const lengths = new Map<string, number>();
  for (const s of steps) {
    for (const [name] of s.heap?.refs ?? []) pointers.add(name);
    for (const [name, v] of s.vars) if (v.kind === 'array' && !lengths.has(name)) lengths.set(name, v.items.length + v.more);
  }
  const data = dataPictures(source, steps, shape);
  const letters = letterBase(source);
  return steps.map((s, i) => {
    const nodes = heapViz(s, pointers, letters);
    const graph = nodes === null ? graphViz(source, s, lengths) : null;
    const plain = data[i] ?? null;
    if (opts.together === true) return beside(nodes ?? graph, plain);
    if (nodes !== null) return nodes;
    if (graph === null) return plain;
    // A union-find run over a graph's edges shows both: the edges given and the sets built so far.
    const forests = plain?.kind === 'data' ? plain.panels.filter((p) => p.type === 'forest') : [];
    return forests.length === 0 ? graph : { kind: 'data', panels: [...forests, { type: 'picture', name: 'graph', viz: graph, changed: [] }], hidden: 0 };
  });
}

/* ------------------------------------------------------------------ the call stack */

export interface LiveFrame {
  readonly fn: string;
  readonly args: ReadonlyArray<readonly [string, string]>;
}

const short = (t: string): string => (t.length > 32 ? `${t.slice(0, 29)}…` : t);

export const liveFrame = (fn: string, args: ReadonlyArray<readonly [string, string]>): LiveFrame => ({ fn, args: args.map(([k, v]) => [k, short(v)] as const) });

/**
 * The stacks from a Python, Java or C++ trace, whose steps say which function they are in and how
 * deep. A call's arguments are the variables it held at the first step inside it that recorded any.
 * Returns undefined entries throughout when the run never called one function from another.
 */
export function foreignStacks(
  steps: ReadonlyArray<{
    readonly event: 'line' | 'call' | 'return';
    readonly func: string;
    readonly depth: number;
    readonly vars: ReadonlyArray<readonly [string, string]>;
    /** The function's own parameters, when the tracer says which of the variables those are. */
    readonly params?: ReadonlyArray<string>;
  }>,
): Array<CallStackView | undefined> {
  if (!steps.some((s) => s.depth > 1)) return steps.map(() => undefined);
  const stack: Array<{ fn: string; args: ReadonlyArray<readonly [string, string]> | null }> = [];
  let top: ReadonlyArray<LiveFrame> = [];
  // Java and C++ record nothing on the call itself: its arguments are read from the first step
  // inside the same call, before any statement of it has run.
  const entryVars = (at: number, depth: number): ReadonlyArray<readonly [string, string]> | null => {
    for (let i = at; i < steps.length; i++) {
      const s = steps[i]!;
      if (s.depth < depth || (s.depth === depth && (s.event === 'return' || (i > at && s.event === 'call')))) return null;
      if (s.depth === depth && s.vars.length > 0) return s.vars;
    }
    return null;
  };
  return steps.map((s, at) => {
    const depth = Math.max(1, s.depth);
    let changed = stack.length !== depth;
    while (stack.length > depth) stack.pop();
    while (stack.length < depth) stack.push({ fn: s.func, args: null });
    if (s.event === 'call') {
      const entry = entryVars(at, depth);
      stack[depth - 1] = { fn: s.func, args: s.params === undefined ? entry : (entry ?? []).filter(([k]) => s.params!.includes(k)) };
      changed = true;
    }
    const frame = stack[depth - 1]!;
    if (frame.args === null && s.event !== 'return' && s.vars.length > 0) {
      frame.args = s.vars;
      changed = true;
    }
    if (changed) top = stack.slice(-20).map((f) => liveFrame(f.fn, f.args ?? []));
    return { frames: top, depth };
  });
}
