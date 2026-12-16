import type { CallStackView, DataPanel, Viz } from '@odyssey/engine-dsa/algo';
import type { Fill } from './fillTable.js';
import { ROWS_SHOWN, type CallTree, type DryRun } from './subjects.js';
import type { Entrance, Link, Obj, Role, Size, Tag, Title, World } from './world.js';

/**
 * The look of each structure: a bin for a stack, a lane for a queue, pillars for numbers, tiles
 * for a map, arrows for a linked list, balls and rods for trees and graphs, a board for a grid.
 * Every part is drawn around (0, 0), centred across and standing on y = 0.
 */

export type Panel = Exclude<DataPanel, { type: 'picture' }>;
export type Row = Extract<DataPanel, { type: 'row' }>;
export type Linked = Extract<Viz, { kind: 'list' | 'tree' | 'trie' | 'graph' }>;

/** One thing on stage: a variable's panel, or the nodes of a linked structure. */
export type Part = { readonly name: string; readonly dim: boolean } & (
  | { readonly kind: 'panel'; readonly panel: Panel; /** The range of a row the code is looking at; the rest is faded. */ readonly window?: { readonly from: number; readonly to: number } }
  /** A tree whose nodes name their parent (-1 for the root). */
  | { readonly kind: 'ntree'; readonly parent: ReadonlyArray<number>; /** Which nodes are linked to their parent yet. */ readonly joined: ReadonlyArray<boolean>; readonly labels: ReadonlyArray<string>; readonly marks: Readonly<Record<string, number>> }
  /** A row of answers filled in one at a time from answers already there. */
  | { readonly kind: 'fill'; readonly fill: Fill }
  | { readonly kind: 'calltree'; readonly tree: CallTree }
  | { readonly kind: 'dryrun'; readonly table: DryRun }
  | { readonly kind: 'viz'; readonly viz: Linked }
  | { readonly kind: 'group'; readonly items: ReadonlyArray<{ readonly id: number; readonly label: string }> }
  | { readonly kind: 'calls'; readonly stack: CallStackView }
  | { readonly kind: 'values'; readonly items: ReadonlyArray<readonly [string, string]>; /** Whole numbers are drawn digit by digit. */ readonly digits?: boolean }
);

export const isNumber = (t: string) => /^-?\d+(\.\d+)?$/.test(t);
export const short = (t: string, n = 12) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const unquoted = (t: string) => t.replace(/^"(.*)"$/s, '$1').replace(/^'(.*)'$/s, '$1');
/** The largest 64-bit number (or a half or a quarter of it): code writes it to mean "no limit yet". */
const ENDLESS = /^"?(-?)(?:922337203685477(?:580[78]|6000)|4611686018427(?:387903|388000)|230584300921369(?:3951|4000))"?$/;
/** A recorded value as a reader would write it: no quotes, and a flat record as its values. */
export function bare(t: string): string {
  const big = ENDLESS.exec(t);
  if (big !== null) return big[1] === '-' ? '-∞' : '∞';
  const rec = /^\w* ?\{([^{}[\]]+)\}$/.exec(t);
  // A node that holds other nodes is known by its own value.
  const node = /^[A-Z]?\w* ?\{(?:val|value|data|key): ([^,{}]+), (?:left|right|next|child|random): /.exec(t);
  if (node !== null) return unquoted(node[1] as string);
  if (rec === null) return unquoted(t);
  const parts = (rec[1] as string).split(/, (?=[\w"'$-]+: )/).map((p) => unquoted(p.includes(': ') ? p.slice(p.indexOf(': ') + 2) : p));
  return parts.join(' · ');
}
/** An argument as a reader would say it: a node by the value it holds, anything long left out. */
export function argText(v: string): string | null {
  if (v === 'undefined' || v.startsWith('ƒ')) return null;
  const node = /^\w* ?\{(?:val|value|data|key): ([^,}]+)/.exec(v);
  return node !== null ? `node ${bare(node[1] as string)}` : /^[A-Z]\w*$/.test(v) && !/^(True|False|None)$/.test(v) ? null : v.length <= 14 ? v : null;
}
export const callText = (c: CallStackView['frames'][number]) =>
  `${c.fn}(${c.args
    .flatMap(([k, v]) => (argText(v) === null ? [] : [`${k}=${String(argText(v))}`]))
    .slice(0, 3)
    .join(', ')})`;
export const CALLS_SHOWN = 7;

export function widthOf(labels: Iterable<string>, min = 0.78): number {
  let longest = 0;
  for (const l of labels) longest = Math.max(longest, l.length);
  return Math.min(3, Math.max(min, 0.34 + longest * 0.19));
}

/** Keys for a row's items, so a value that moves is the same block before and after. */
export class RowKeys {
  private prev: string[] = [];
  private keys: string[] = [];
  private next = 0;
  /** Keys first given out in the latest step. */
  arrived: ReadonlySet<string> = new Set();
  constructor(private readonly name: string) {}
  step(values: ReadonlyArray<string>): string[] {
    const { prev, keys } = this;
    const fresh = () => `${this.name}:${String(this.next++)}`;
    let out: string[];
    if (values.length === prev.length) {
      out = [...keys];
      const diff = values.flatMap((v, i) => (v === prev[i] ? [] : [i]));
      const [p, q] = diff;
      if (diff.length === 2 && p !== undefined && q !== undefined && values[p] === prev[q] && values[q] === prev[p]) [out[p], out[q]] = [out[q] as string, out[p] as string];
    } else {
      // Taken off the front, or added to the front, keeps the others; otherwise the start is kept.
      const added = values.length - prev.length;
      let drop = 0;
      const tailStays = (s: number) => prev.slice(s).every((v, i) => v === values[i]);
      while (drop < prev.length && !tailStays(drop)) drop++;
      if (prev.length > 0 && drop < prev.length) out = [...keys.slice(drop), ...values.slice(prev.length - drop).map(fresh)];
      else if (added > 0 && prev.length > 0 && prev.every((v, i) => v === values[i + added])) out = [...values.slice(0, added).map(fresh), ...keys];
      else {
        let same = 0;
        while (same < prev.length && same < values.length && prev[same] === values[same]) same++;
        out = values.map((_, i) => (i < same ? (keys[i] as string) : fresh()));
      }
    }
    const old = new Set(keys);
    this.arrived = new Set(prev.length === 0 && values.length > 1 ? [] : out.filter((k) => !old.has(k)));
    this.prev = [...values];
    this.keys = out;
    return out;
  }
}

/** Facts about a part over the whole run, so its size and scale do not jump between steps. */
export interface PartFacts {
  readonly keys: RowKeys;
  /** A stack the code pushes at the front of (Java's ArrayDeque): index 0 is the top. */
  topFirst: boolean;
  /** The most values a row ever holds. */
  most: number;
  use: Row['use'] | undefined;
  lo: number;
  hi: number;
  numeric: boolean;
  width: number;
  size: Size;
  /** Where each list node first stood. */
  readonly places: Map<number, { x: number; row: number }>;
  rows: number;
  graph: ReadonlyArray<{ x: number; y: number }>;
}
export const newFacts = (name: string): PartFacts => ({ keys: new RowKeys(name), topFirst: false, most: 0, use: undefined, lo: 0, hi: 1, numeric: true, width: 0.78, size: { w: 1, h: 1 }, places: new Map(), rows: 0, graph: [] });

// ---------------------------------------------------------------------- layouts

const TAGS = 1.15;

interface TreeNode {
  readonly id: number;
  readonly kids: ReadonlyArray<number>;
}

/** Parents above and between their children; every node gets its own column. */
function placeForest(nodes: ReadonlyArray<TreeNode>, roots: ReadonlyArray<number>, binary: boolean): { at: Map<number, { x: number; y: number }>; w: number; deep: number } {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const at = new Map<number, { x: number; y: number }>();
  const seen = new Set<number>();
  let col = 0;
  let deep = 0;
  const walk = (id: number, y: number): number | null => {
    const n = byId.get(id);
    if (n === undefined || seen.has(id)) return null;
    seen.add(id);
    deep = Math.max(deep, y);
    let x: number;
    if (binary) {
      const [l, r] = n.kids;
      if (l !== undefined) walk(l, y + 1);
      x = col++;
      if (r !== undefined) walk(r, y + 1);
    } else {
      const xs = n.kids.map((k) => walk(k, y + 1)).filter((v): v is number => v !== null);
      x = xs.length === 0 ? col++ : (Math.min(...xs) + Math.max(...xs)) / 2;
    }
    at.set(id, { x, y });
    return x;
  };
  const child = new Set(nodes.flatMap((n) => n.kids));
  for (const r of [...roots, ...nodes.filter((n) => !child.has(n.id)).map((n) => n.id), ...nodes.map((n) => n.id)]) walk(r, 0);
  return { at, w: Math.max(1, col), deep };
}

/** A graph that is a tree stands as one: the root on top, children below. Null for any other graph. */
function placeTree(n: number, edges: ReadonlyArray<readonly [number, number]>): Array<{ x: number; y: number }> | null {
  const pairs = new Set(edges.filter(([a, b]) => a !== b).map(([a, b]) => `${String(Math.min(a, b))}-${String(Math.max(a, b))}`));
  if (n < 4 || pairs.size !== n - 1) return null;
  const near = Array.from({ length: n }, (): number[] => []);
  for (const p of pairs) {
    const [a, b] = p.split('-').map(Number) as [number, number];
    near[a]?.push(b);
    near[b]?.push(a);
  }
  // Edges that all point one way name the root; otherwise it is node 0.
  const into = new Set(edges.map(([, b]) => b));
  const tops = near.flatMap((_, i) => (into.has(i) ? [] : [i]));
  const root = tops.length === 1 ? tops[0]! : 0;
  const kids = near.map((): number[] => []);
  const seen = new Set([root]);
  for (const at of seen)
    for (const k of near[at]!) {
      if (seen.has(k)) continue;
      seen.add(k);
      kids[at]!.push(k);
    }
  if (seen.size !== n) return null;
  const t = placeForest(kids.map((k, id) => ({ id, kids: k })), [root], false);
  return near.map((_, i) => ({ x: (t.at.get(i)?.x ?? 0) * 1.35, y: -(t.at.get(i)?.y ?? 0) * 1.7 }));
}

/** A settled spring layout, the same for the same graph every time. */
export function placeGraph(n: number, edges: ReadonlyArray<readonly [number, number]>): Array<{ x: number; y: number }> {
  const tree = placeTree(n, edges);
  if (tree !== null) return tree;
  const R = Math.max(1.5, n * 0.42);
  const p = Array.from({ length: n }, (_, i) => ({ x: R * 1.35 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), y: R * Math.sin((2 * Math.PI * i) / n + Math.PI / 2) }));
  if (n < 4) return p;
  for (let it = 0; it < 400; it++) {
    const cool = 0.12 * (1 - it / 400);
    const f = p.map(() => ({ x: 0, y: 0 }));
    const pull = (i: number, dx: number, dy: number) => {
      f[i]!.x += dx;
      f[i]!.y += dy;
    };
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = p[i]!.x - p[j]!.x;
        const dy = p[i]!.y - p[j]!.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const k = 3.2 / (d * d * d);
        pull(i, dx * k, dy * k);
        pull(j, -dx * k, -dy * k);
      }
    for (const [a, b] of edges) {
      const A = p[a];
      const B = p[b];
      if (a === b || A === undefined || B === undefined) continue;
      const d = Math.hypot(B.x - A.x, B.y - A.y) || 0.01;
      const k = ((d - 1.9) * 0.8) / d;
      pull(a, (B.x - A.x) * k, (B.y - A.y) * k);
      pull(b, (A.x - B.x) * k, (A.y - B.y) * k);
    }
    p.forEach((q, i) => {
      q.x += Math.max(-0.5, Math.min(0.5, f[i]!.x * cool)) - q.x * 0.002;
      q.y += Math.max(-0.5, Math.min(0.5, f[i]!.y * cool)) - q.y * 0.008;
    });
  }
  return p;
}

export interface Drawn {
  readonly w: number;
  readonly world: World;
}

function marksAt(marks: Readonly<Record<string, number | null>>, keyOf: (i: number) => string | undefined, prefix: string, side: Tag['side'] = 'below'): Tag[] {
  const rows = new Map<string, number>();
  return Object.entries(marks).flatMap(([name, i]) => {
    const at = i === null ? undefined : keyOf(i);
    if (at === undefined) return [];
    const row = rows.get(at) ?? 0;
    rows.set(at, row + 1);
    return [{ key: `${prefix}/${name}`, text: name, at, row, side }];
  });
}

const titled = (name: string, y: number, note?: string): Title => ({ key: `${name}#t`, x: 0, y, text: name, ...(note === undefined ? {} : { note }) });

// ---------------------------------------------------------------------- rows

function drawStack(p: Row, keys: ReadonlyArray<string>, f: PartFacts): Drawn {
  const n = p.values.length;
  const h = 0.56;
  const objs: Obj[] = p.values.map((v, i) => {
    const level = f.topFirst ? n - 1 - i : i;
    return { key: keys[i] as string, shape: 'block', x: 0, y: 0.75 + level * (h + 0.05), w: f.width + 0.5, h, label: short(bare(v), 16), role: f.keys.arrived.has(keys[i] as string) ? 'changed' : level === n - 1 ? 'wait' : 'idle', enter: 'drop' };
  });
  const top = keys[f.topFirst ? 0 : n - 1];
  return {
    w: f.width + 1.7,
    world: {
      objs: [{ key: `${p.name}#bin`, shape: 'frame', x: 0, y: 0.73, w: f.width + 0.62, h: 1.5, label: '', role: 'idle' }, ...objs],
      links: [],
      tags: top === undefined ? [] : [{ key: `${p.name}#top`, text: 'top', at: top, row: 0, side: 'above' }],
      titles: [{ ...titled(p.name, 0.32, n === 0 ? 'stack, empty' : 'stack'), under: true }],
    },
  };
}

function drawRow(p: Row, f: PartFacts, window?: { readonly from: number; readonly to: number }): Drawn {
  const keys = f.keys.step(p.values);
  if (f.use === 'stack') return drawStack(p, keys, f);
  const pitch = f.width + 0.08;
  const line = p.values.length * pitch;
  const queue = f.use === 'queue' || f.use === 'deque';
  const tall = f.numeric && !queue && !p.chars;
  const marked = new Set(Object.values(p.marks));
  // A long row of wide blocks is broken into lines, as text is.
  const per = !tall && !queue && f.most * pitch > 16 ? Math.max(4, Math.ceil(f.most / Math.ceil((f.most * pitch) / 12))) : Infinity;
  const lines = per === Infinity ? 1 : Math.max(1, Math.ceil(p.values.length / per));
  const wide = lines === 1 ? line : per * pitch;
  const foot = (l: number) => TAGS + (lines - 1 - l) * 2.1;
  const outside = (i: number) => window !== undefined && (i < window.from || i > window.to);
  const objs: Obj[] = p.values.map((v, i) => ({
    key: keys[i] as string,
    shape: 'block',
    x: per === Infinity ? -line / 2 + (i + 0.5) * pitch : -wide / 2 + ((i % per) + 0.5) * pitch,
    y: per === Infinity ? TAGS : foot(Math.floor(i / per)),
    w: f.width,
    h: tall ? 0.34 + 1.3 * Math.max(0, Math.min(1.12, (Number(v) - f.lo) / Math.max(1, f.hi - f.lo))) : 0.78,
    label: short(bare(v), 18),
    ...(tall ? { labelAt: 'top' as const } : {}),
    sub: String(i),
    role: (queue ? f.keys.arrived.has(keys[i] as string) : p.changed.includes(i)) ? 'changed' : marked.has(i) ? 'active' : queue && i === 0 ? 'wait' : 'idle',
    lift: marked.has(i) && !queue,
    ...(outside(i) ? { dim: true } : {}),
    enter: (queue ? 'fromRight' : 'grow') as Entrance,
  }));
  const front = keys[0];
  const note = p.values.length === 0 ? 'empty' : p.more > 0 ? `${String(p.more)} more not drawn` : queue ? (f.use === 'deque' ? 'double-ended queue' : 'queue') : undefined;
  return {
    w: Math.max(wide, 1.6),
    world: {
      objs: [...Array.from({ length: lines }, (_, l): Obj => ({ key: `${p.name}#floor${l === 0 ? '' : String(l)}`, shape: 'slab', x: 0, y: foot(l) - 0.1, w: Math.max(wide, 1.2) + 0.3, h: 0.1, d: 1.05, label: '', role: 'idle' })), ...objs],
      links: [],
      tags: [...marksAt(queue ? {} : p.marks, (i) => keys[i], p.name), ...(queue && front !== undefined ? [{ key: `${p.name}#front`, text: 'front', at: front, row: 0, side: 'above' as const }] : [])],
      titles: [titled(p.name, foot(0) + (tall ? 2.6 : queue ? 2.1 : 1.4), note)],
    },
  };
}

// ---------------------------------------------------------------------- panels

function drawPanel(name: string, p: Panel, f: PartFacts, window?: { readonly from: number; readonly to: number }): Drawn {
  switch (p.type) {
    case 'row':
      return drawRow(p, f, window);
    case 'tree': {
      const keys = f.keys.step(p.values);
      const n = Math.min(p.values.length, 63 + p.root);
      const nodes = Array.from({ length: Math.max(0, n - p.root) }, (_, k) => {
        const i = k + p.root;
        const c = p.root === 0 ? 2 * i + 1 : 2 * i;
        return { id: i, kids: [c, c + 1].filter((x) => x < n) };
      });
      const t = placeForest(nodes, [p.root], true);
      const y = (d: number) => TAGS + 0.3 + (t.deep - d) * 1.35;
      const spot = (i: number) => t.at.get(i) ?? { x: 0, y: 0 };
      return {
        w: t.w * 0.92,
        world: {
          objs: nodes.map((m) => ({ key: keys[m.id] as string, shape: 'ball', x: (spot(m.id).x - (t.w - 1) / 2) * 0.92, y: y(spot(m.id).y), w: 0.84, h: 0.84, label: short(bare(p.values[m.id] ?? ''), 8), sub: `[${String(m.id)}]`, role: p.changed.includes(m.id) ? 'changed' : m.id === p.root ? 'wait' : 'idle' })),
          links: nodes.flatMap((m) => m.kids.map((k) => ({ key: `${name}/${String(k)}`, from: keys[m.id] as string, to: keys[k] as string, directed: false, role: 'muted' as Role }))),
          tags: marksAt(p.marks, (i) => keys[i], name),
          titles: [titled(name, y(0) + 1.1, p.values.length <= p.root ? 'empty' : p.by === 'library' ? 'heap: the top is always next' : 'the array, seen as a tree')],
        },
      };
    }
    case 'grid': {
      const cols = Math.max(1, ...p.rows.map((r) => r.length));
      const pitch = f.width + 0.07;
      // A tall, thin board (a list of short lists) stands as a few columns side by side.
      const span = cols * pitch + 1.1;
      const blocks = p.rows.length > 9 ? Math.max(1, Math.min(Math.ceil(p.rows.length / 6), Math.floor(13 / span))) : 1;
      const per = Math.ceil(p.rows.length / blocks);
      const left = (i: number) => (Math.floor(i / per) - (blocks - 1) / 2) * span;
      const rowY = (i: number) => 0.45 + (per - 1 - (i % per)) * 0.74;
      const colX = (j: number) => (j - (cols - 1) / 2) * pitch;
      const objs: Obj[] = p.rows.flatMap((r, i) =>
        r.map((v, j): Obj => {
          const key = `${String(i)},${String(j)}`;
          const changed = p.changed.includes(key);
          const at = p.at.includes(key);
          return { key: `${name}:${key}`, shape: 'block', x: left(i) + colX(j), y: rowY(i), w: f.width, h: 0.67, d: 0.3, label: short(bare(v), 8), role: changed ? 'changed' : at ? 'active' : /^(0|false|\.|null|none|inf|infinity)?$/i.test(bare(v)) ? 'muted' : 'idle', lift: changed || at };
        }),
      );
      const heads: Title[] = [
        ...p.rows.map((_, i): Title => ({ key: `${name}#r${String(i)}`, x: left(i) + colX(0) - pitch / 2 - 0.35, y: rowY(i) + 0.33, text: String(i) })),
        ...(blocks > 1 ? [] : Array.from({ length: cols }, (_, j): Title => ({ key: `${name}#c${String(j)}`, x: colX(j), y: 0.15, text: String(j) }))),
      ];
      return { w: blocks > 1 ? blocks * span : cols * pitch + 1, world: { objs, links: [], tags: [], titles: [titled(name, rowY(0) + 1.25, p.cut ? 'part of it is not drawn' : undefined), ...heads] } };
    }
    case 'map': {
      const w = f.width;
      const pitch = (p.set ? w : w * 2) + 0.35;
      const per = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(p.entries.length * 2))));
      const lines = Math.max(1, Math.ceil(p.entries.length / per));
      const objs: Obj[] = p.entries.flatMap(([k, v], i): Obj[] => {
        const line = Math.floor(i / per);
        const here = Math.min(per, p.entries.length - line * per);
        const x = ((i % per) - (here - 1) / 2) * pitch;
        const y = 0.3 + (lines - 1 - line) * 0.95;
        const hot = p.changed.includes(k);
        const key = `${name}:${k}`;
        if (p.set) return [{ key, shape: 'block', x, y, w, h: 0.72, label: short(bare(k), 14), role: hot ? 'changed' : 'idle' }];
        return [
          { key, shape: 'block', x: x - w / 2, y, w, h: 0.72, label: short(bare(k), 14), role: 'muted' },
          { key: `${key}=`, shape: 'block', x: x + w / 2, y, w, h: 0.72, label: short(bare(v), 14), role: hot ? 'changed' : 'wait' },
        ];
      });
      const note = p.entries.length === 0 ? (p.set ? 'set, empty' : 'map, empty') : p.set ? 'set' : 'map: key, value';
      return { w: Math.max(1.6, per * pitch), world: { objs, links: [], tags: [], titles: [titled(name, 0.3 + lines * 0.95 + 0.5, p.more > 0 ? `${note}, ${String(p.more)} more not drawn` : note)] } };
    }
    case 'bits': {
      const objs: Obj[] = [];
      const heads: Title[] = [];
      p.rows.forEach((r, i) => {
        const y = 0.3 + (p.rows.length - 1 - i) * 0.85;
        heads.push({ key: `${name}#${r.label}`, x: -(p.width * 0.56) / 2 - 1.5, y: y + 0.28, max: 2.5, text: `${short(r.label, 9)} = ${String(r.value)}` });
        const bits = BigInt.asUintN(p.width, BigInt(Math.trunc(r.value)));
        for (let b = 0; b < p.width; b++) {
          const on = ((bits >> BigInt(p.width - 1 - b)) & 1n) === 1n;
          objs.push({ key: `${name}:${r.label}:${String(b)}`, shape: 'block', x: (b - (p.width - 1) / 2) * 0.56, y, w: 0.48, h: 0.5, d: 0.36, label: on ? '1' : '0', role: on ? (p.changed.includes(r.label) ? 'changed' : 'active') : 'muted', lift: on });
        }
      });
      return { w: p.width * 0.56 + 5.4, world: { objs, links: [], tags: [], titles: [{ key: `${name}#t`, x: 0, y: 0.3 + p.rows.length * 0.85 + 0.25, text: 'in binary' }, ...heads] } };
    }
    case 'spans': {
      const W = 9;
      const range = Math.max(1, p.hi - p.lo);
      const marked = new Set(Object.values(p.marks));
      const objs: Obj[] = p.spans.map(([a, b], i): Obj => {
        const w = Math.max(0.25, ((b - a) / range) * W);
        return { key: `${name}:${String(i)}`, shape: 'block', x: ((a - p.lo) / range) * W - W / 2 + w / 2, y: 0.5 + (p.spans.length - 1 - i) * 0.6, w, h: 0.46, d: 0.5, label: `${String(a)}–${String(b)}`, role: p.changed.includes(i) ? 'changed' : marked.has(i) ? 'active' : 'idle', enter: 'fromRight' };
      });
      return { w: W + 0.6, world: { objs: [{ key: `${name}#line`, shape: 'slab', x: 0, y: 0.32, w: W + 0.3, h: 0.08, label: '', role: 'idle' }, ...objs], links: [], tags: [], titles: [titled(name, 0.5 + p.spans.length * 0.6 + 0.5, `on a line from ${String(p.lo)} to ${String(p.hi)}`)] } };
    }
    case 'forest': {
      const kids = new Map<number, number[]>();
      p.parent.forEach((q, i) => {
        if (q !== i) kids.set(q, [...(kids.get(q) ?? []), i]);
      });
      const nodes = p.parent.map((_, i) => ({ id: i, kids: kids.get(i) ?? [] }));
      const t = placeForest(nodes, p.parent.flatMap((q, i) => (q === i ? [i] : [])), false);
      const key = (i: number) => `${name}:${String(i)}`;
      const y = (d: number) => TAGS + 0.2 + (t.deep - d) * 1.3;
      return {
        w: t.w * 1.05,
        world: {
          objs: nodes.map((m) => ({ key: key(m.id), shape: 'ball', x: ((t.at.get(m.id)?.x ?? 0) - (t.w - 1) / 2) * 1.05, y: y(t.at.get(m.id)?.y ?? 0), w: 0.84, h: 0.84, label: String(m.id), role: p.changed.includes(m.id) ? 'changed' : p.parent[m.id] === m.id ? 'wait' : 'idle' })),
          links: p.parent.flatMap((q, i) => (q === i ? [] : [{ key: `${name}/${String(i)}`, from: key(i), to: key(q), directed: true, role: (p.changed.includes(i) ? 'changed' : 'muted') as Role }])),
          tags: marksAt(p.marks, (i) => (i < p.parent.length ? key(i) : undefined), name),
          titles: [titled(name, y(0) + 1.1, 'each one points up to its parent')],
        },
      };
    }
  }
}

// ---------------------------------------------------------------------- linked things

/** What a node holds and points at: when this differs from the step before, the node changed. */
export function signsOf(viz: Linked): Map<string, string> {
  const out = new Map<string, string>();
  if (viz.kind === 'list') for (const n of viz.nodes) out.set(`n${String(n.id)}`, `${String(n.value)}>${String(n.next)}`);
  if (viz.kind === 'tree') for (const n of viz.nodes) out.set(`n${String(n.id)}`, `${String(n.value)}>${String(n.left)},${String(n.right)}`);
  return out;
}

function drawLinked(viz: Linked, f: PartFacts, before: ReadonlyMap<string, string>): Drawn {
  const now = signsOf(viz);
  const changed = (key: string) => before.has(key) && before.get(key) !== now.get(key);
  const role = (key: string, marked: boolean): Role => (changed(key) ? 'changed' : marked ? 'active' : 'idle');
  const key = (id: number) => `n${String(id)}`;
  switch (viz.kind) {
    case 'list': {
      const ids = new Set(viz.nodes.map((n) => n.id));
      const next = new Map(viz.nodes.map((n) => [n.id, n.next]));
      const targets = new Set(viz.nodes.map((n) => n.next));
      // A node keeps the place it first stood in; only the arrows move when links are rewired.
      for (const s of [...viz.nodes.filter((n) => !targets.has(n.id)), ...viz.nodes]) {
        if (f.places.has(s.id)) continue;
        const row = f.rows++;
        let x = 0;
        for (let at: number | null | undefined = s.id; at != null && ids.has(at) && !f.places.has(at); at = next.get(at)) f.places.set(at, { x: x++, row });
      }
      const cols = Math.max(0, ...[...f.places.values()].map((p) => p.x)) + 1;
      const pitch = f.width + 0.75;
      const y = (r: number) => TAGS + 0.5 - r * 2.5;
      const marked = new Set(Object.values(viz.marks).filter((v): v is number => v !== null));
      const place = (id: number) => f.places.get(id) ?? { x: 0, row: 0 };
      const objs: Obj[] = viz.nodes.map((n) => ({ key: key(n.id), shape: 'block', x: (place(n.id).x - (cols - 1) / 2) * pitch, y: y(place(n.id).row), w: f.width, h: 0.8, label: short(bare(String(n.value)), 10), role: role(key(n.id), marked.has(n.id)), lift: marked.has(n.id) }));
      const links: Link[] = viz.nodes.flatMap((n): Link[] => {
        if (n.next === null || !ids.has(n.next)) return [];
        const a = place(n.id);
        const b = place(n.next);
        const flat = a.row === b.row && b.x === a.x + 1;
        return [{ key: `${key(n.id)}/next`, from: key(n.id), to: key(n.next), directed: true, bend: flat ? 0 : a.row === b.row ? 0.55 + Math.min(1, Math.abs(a.x - b.x) * 0.12) : 0.2, role: changed(key(n.id)) ? 'changed' : 'wait' }];
      });
      const nulls = Object.entries(viz.marks).filter(([, v]) => v === null).map(([k]) => k);
      return { w: cols * pitch, world: { objs, links, tags: marksAt(viz.marks, (i) => (ids.has(i) ? key(i) : undefined), '@list'), titles: [{ key: '@list#t', x: 0, y: y(0) + 2.2, text: 'linked list', ...(nulls.length > 0 ? { note: `null right now: ${nulls.join(', ')}` } : {}) }] } };
    }
    case 'tree': {
      const ids = new Set(viz.nodes.map((n) => n.id));
      // A missing child keeps its side: -1 holds the empty place.
      const t = placeForest(viz.nodes.map((n) => ({ id: n.id, kids: [n.left ?? -1, n.right ?? -1] })), viz.root === null ? [] : [viz.root], true);
      const marks = viz.learner?.marks ?? {};
      const marked = new Set(Object.values(marks).filter((v): v is number => v !== null));
      const y = (d: number) => TAGS + 0.3 + (t.deep - d) * 1.45;
      const spot = (i: number) => t.at.get(i) ?? { x: 0, y: 0 };
      return {
        w: t.w * 0.98,
        world: {
          objs: viz.nodes.map((n) => ({ key: key(n.id), shape: 'ball', x: (spot(n.id).x - (t.w - 1) / 2) * 0.98, y: y(spot(n.id).y), w: 0.9, h: 0.9, label: short(bare(String(n.value)), 8), role: role(key(n.id), marked.has(n.id)), lift: marked.has(n.id) })),
          links: viz.nodes.flatMap((n) => [n.left, n.right].flatMap((k, s) => (k === null || !ids.has(k) ? [] : [{ key: `${key(n.id)}/${String(s)}`, from: key(n.id), to: key(k), directed: false, role: (marked.has(k) ? 'active' : 'muted') as Role }]))),
          tags: marksAt(marks, (i) => (ids.has(i) ? key(i) : undefined), '@tree'),
          titles: [{ key: '@tree#t', x: 0, y: y(0) + 1, text: viz.nodes.length === 0 ? 'empty tree' : 'tree' }],
        },
      };
    }
    case 'trie': {
      const kids = new Map<number, number[]>();
      for (const n of viz.nodes) if (n.parent !== null) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n.id]);
      const t = placeForest(viz.nodes.map((n) => ({ id: n.id, kids: kids.get(n.id) ?? [] })), [], false);
      const marks = viz.learner?.marks ?? {};
      const marked = new Set(Object.values(marks));
      const y = (d: number) => TAGS + 0.2 + (t.deep - d) * 1.2;
      const spot = (i: number) => t.at.get(i) ?? { x: 0, y: 0 };
      return {
        w: t.w * 0.98,
        world: {
          objs: viz.nodes.map((n) => ({ key: key(n.id), shape: 'ball', x: (spot(n.id).x - (t.w - 1) / 2) * 0.98, y: y(spot(n.id).y), w: 0.78, h: 0.78, label: n.parent === null ? '' : n.ch, role: marked.has(n.id) ? 'active' : n.end > 0 ? 'done' : 'idle', lift: marked.has(n.id) })),
          links: viz.nodes.flatMap((n) => (n.parent === null ? [] : [{ key: `${key(n.id)}/up`, from: key(n.parent), to: key(n.id), directed: false, role: 'muted' as Role }])),
          tags: marksAt(marks, key, '@trie'),
          titles: [{ key: '@trie#t', x: 0, y: y(0) + 1, ...(viz.nodes.some((n) => n.end > 0) || viz.nodes.length < 2 ? { text: 'trie', note: 'green ends a word' } : { text: 'tree' }) }],
        },
      };
    }
    case 'graph': {
      const xs = f.graph.map((p) => p.x);
      const ys = f.graph.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs, Infinity), Math.max(...xs, -Infinity), Math.min(...ys, Infinity), Math.max(...ys, -Infinity)];
      const marks = viz.learner?.marks ?? {};
      const marked = new Set(Object.values(marks));
      const node = (i: number) => `g${String(i)}`;
      const column = viz.learner?.column ?? null;
      const done = new Set(viz.settled);
      const pairs = new Set(viz.edges.map((e) => `${String(e.u)}-${String(e.v)}`));
      const weighted = viz.edges.some((e) => Number.isFinite(e.w) && e.w !== 1);
      return {
        w: x1 - x0 + 1.6,
        world: {
          objs: Array.from({ length: viz.n }, (_, i): Obj => ({ key: node(i), shape: 'ball', x: (f.graph[i]?.x ?? 0) - (x0 + x1) / 2, y: (f.graph[i]?.y ?? 0) - y0 + 0.9, w: 0.92, h: 0.92, label: String(i), ...(column === null ? {} : { sub: `${short(column.name, 6)} ${short(column.values[i] ?? '', 6)}` }), role: marked.has(i) ? 'active' : done.has(i) ? 'done' : 'idle', lift: marked.has(i) })),
          links: viz.edges.map((e) => ({ key: `g/${String(e.u)}-${String(e.v)}`, from: node(e.u), to: node(e.v), directed: viz.directed, bend: viz.directed && pairs.has(`${String(e.v)}-${String(e.u)}`) ? 0.18 : 0, role: marked.has(e.u) && marked.has(e.v) ? 'active' : 'muted', ...(weighted ? { label: String(e.w) } : {}) })),
          tags: marksAt(marks, (i) => (i < viz.n ? node(i) : undefined), '@graph', 'above'),
          titles: [{ key: '@graph#t', x: 0, y: y1 - y0 + 2.7, text: 'graph', ...(done.size > 0 ? { note: 'green has been visited' } : {}) }],
        },
      };
    }
  }
}

// ---------------------------------------------------------------------- everything

export function drawPart(part: Part, f: PartFacts, before: ReadonlyMap<string, string>, changed: ReadonlySet<string>): Drawn {
  const { name } = part;
  switch (part.kind) {
    case 'panel':
      return drawPanel(name, part.panel, f, part.window);
    case 'viz':
      return drawLinked(part.viz, f, before);
    case 'group': {
      const line = part.items.length * 0.96;
      return {
        w: Math.max(2, line),
        world: {
          objs: [
            { key: `${name}#floor`, shape: 'slab', x: 0, y: 0.6, w: Math.max(line, 1.4) + 0.3, h: 0.1, d: 1, label: '', role: 'idle' },
            ...part.items.map((x, i): Obj => ({ key: `${name}:${String(x.id)}`, shape: 'ball', x: (i - (part.items.length - 1) / 2) * 0.96, y: 1.12, w: 0.84, h: 0.84, label: short(bare(x.label), 8), role: i === 0 ? 'wait' : 'idle', enter: 'fromRight' })),
          ],
          links: [],
          tags: [],
          titles: [{ ...titled(name, 0.3, part.items.length === 0 ? 'empty' : 'nodes waiting, in order'), under: true }],
        },
      };
    }
    case 'calls': {
      const shown = part.stack.frames.slice(-CALLS_SHOWN);
      const hidden = part.stack.depth - shown.length;
      return {
        w: f.width,
        world: {
          objs: shown.map((c, i): Obj => ({ key: `call:${String(hidden + i)}`, shape: 'block', x: 0, y: 0.7 + i * 0.6, w: f.width, h: 0.52, d: 0.7, label: short(callText(c), 32), role: i === shown.length - 1 ? 'active' : 'idle', enter: 'drop' })),
          links: [],
          tags: [],
          titles: [{ key: 'calls#t', x: 0, y: 0.35, text: 'calls running', note: hidden > 0 ? `${String(hidden)} more below` : 'newest on top', under: true }],
        },
      };
    }
    case 'ntree': {
      const t = placeForest(part.parent.map((_, id) => ({ id, kids: part.parent.flatMap((q, k) => (q === id ? [k] : [])) })), part.parent.flatMap((q, i) => (q === -1 ? [i] : [])), false);
      const key = (i: number) => `${name}:${String(i)}`;
      const spot = (i: number) => t.at.get(i) ?? { x: 0, y: 0 };
      const y = (d: number) => TAGS + 0.3 + (t.deep - d) * 1.45;
      const marked = new Set(Object.values(part.marks));
      return {
        w: t.w * 1.1,
        world: {
          objs: part.parent.map((_, i): Obj => ({ key: key(i), shape: 'ball', x: (spot(i).x - (t.w - 1) / 2) * 1.1, y: y(spot(i).y), w: 0.9, h: 0.9, label: short(part.labels[i] ?? String(i), 8), role: marked.has(i) ? 'active' : 'idle', lift: marked.has(i) })),
          links: part.parent.flatMap((q, i): Link[] => (q === -1 || part.joined[i] !== true ? [] : [{ key: `${name}/${String(i)}`, from: key(q), to: key(i), directed: false, role: marked.has(i) && marked.has(q) ? 'active' : 'muted' }])),
          tags: marksAt(part.marks, key, name),
          titles: [{ key: `${name}#t`, x: 0, y: y(0) + 1, text: 'tree', ...(name === 'nodes' ? {} : { note: `kept in ${name}` }) }],
        },
      };
    }
    case 'fill': {
      const { values, written, target, reads, marks } = part.fill;
      const pitch = f.width + 0.22;
      const x = (i: number) => (i - (values.length - 1) / 2) * pitch;
      const key = (i: number) => `${name}:${String(i)}`;
      return {
        w: values.length * pitch + 0.2,
        world: {
          objs: [
            { key: `${name}#floor`, shape: 'slab', x: 0, y: TAGS - 0.1, w: values.length * pitch + 0.3, h: 0.1, d: 1.05, label: '', role: 'idle' },
            ...values.map((v, i): Obj => {
              const on = written[i] === true;
              // An empty slot is a low tray; the answer stands up in it once the code has written it.
              return { key: key(i), shape: 'block', x: x(i), y: TAGS, w: f.width, h: on ? 0.95 : 0.16, d: on ? 0.34 : 0.7, label: on ? short(bare(v), 10) : '', sub: String(i), role: i === target ? 'changed' : reads.includes(i) ? 'active' : on ? 'idle' : 'muted' };
            }),
          ],
          links: target === null ? [] : reads.map((r): Link => ({ key: `${name}/${String(r)}`, from: key(r), to: key(target), directed: true, over: true, bend: 0.75 + 0.35 * Math.abs(target - r), role: 'active' })),
          tags: marksAt(marks, (i) => (i >= 0 && i < values.length ? key(i) : undefined), name),
          titles: [titled(name, TAGS + 3, `${String(written.filter(Boolean).length)} of ${String(values.length)} filled in`)],
        },
      };
    }
    case 'calltree': {
      const { nodes, whole, width, title, note } = part.tree;
      const frame = whole ?? nodes;
      const t = placeForest(frame.map((c) => ({ id: c.id, kids: frame.filter((k) => k.parent === c.id).map((k) => k.id) })), [], false);
      const pitch = width + 0.25;
      const key = (id: number) => `call:${String(id)}`;
      const spot = (id: number) => t.at.get(id) ?? { x: 0, y: 0 };
      const y = (d: number) => 0.6 + (t.deep - d) * 1.35;
      return {
        w: t.w * pitch,
        world: {
          objs: nodes.map((c): Obj => ({ key: key(c.id), shape: 'block', x: (spot(c.id).x - (t.w - 1) / 2) * pitch, y: y(spot(c.id).y), w: width, h: 0.62, d: 0.4, label: c.label, ...(c.value === null ? {} : { sub: `gives ${bare(c.value)}` }), role: c.state === 'now' ? 'active' : c.state === 'open' ? 'idle' : 'muted', lift: c.state === 'now' })),
          links: nodes.flatMap((c): Link[] => (c.parent === -1 ? [] : [{ key: `${key(c.id)}/up`, from: key(c.parent), to: key(c.id), directed: false, role: c.state === 'back' ? 'muted' : 'active' }])),
          tags: [],
          titles: [{ key: 'calls#t', x: 0, y: y(0) + 1.2, text: title, note }],
        },
      };
    }
    case 'dryrun': {
      const { columns, rows, changed: hot, rounds } = part.table;
      const pitch = f.width + 0.12;
      const x = (i: number) => (i - (columns.length - 1) / 2) * pitch;
      const y = (r: number) => 0.3 + (ROWS_SHOWN - 1 - r) * 0.72;
      return {
        w: columns.length * pitch,
        world: {
          objs: rows.flatMap((row, r) =>
            row.map((v, i): Obj => {
              const now = r === rows.length - 1;
              return { key: `dry:${String(rounds[r])}:${String(i)}`, shape: 'block', x: x(i), y: y(r), w: f.width, h: 0.62, d: 0.3, label: short(v, 14), role: now && hot.includes(i) ? 'changed' : now ? 'idle' : 'muted', lift: now && hot.includes(i) };
            }),
          ),
          links: [],
          tags: [],
          titles: columns.map((c, i): Title => ({ key: `dry#${c}`, x: x(i), y: y(0) + 1, text: c, max: f.width })),
        },
      };
    }
    case 'values': {
      if (part.digits === true) {
        const most = Math.max(1, f.most);
        const tile = 0.82;
        const lineY = (i: number) => 0.4 + (part.items.length - 1 - i) * 1.15;
        const right = (most * tile) / 2;
        return {
          w: most * tile + 4,
          world: {
            objs: part.items.flatMap(([k, v], i): Obj[] => {
              const role: Role = changed.has(k) ? 'changed' : 'idle';
              if (!isNumber(v)) return [{ key: `v:${k}`, shape: 'block', x: -(most * tile) / 2 + 1.2, y: lineY(i), w: 2.4, h: 0.82, label: short(bare(v), 14), role }];
              // Digits are counted from the right, so the ones that stay are the ones that stand still.
              return [...v].map((ch, j): Obj => ({ key: `v:${k}:${String(v.length - 1 - j)}`, shape: 'block', x: right - (v.length - 1 - j + 0.5) * tile, y: lineY(i), w: tile - 0.08, h: 0.82, d: 0.4, label: ch, role, enter: 'fromRight' }));
            }),
            links: [],
            tags: [],
            titles: part.items.map(([k], i): Title => ({ key: `v#${k}`, x: -(most * tile) / 2 - 1, y: lineY(i) + 0.4, text: k, max: 1.6 })),
          },
        };
      }
      const n = part.items.length;
      const per = Math.max(1, Math.min(5, Math.ceil(Math.sqrt(n * 1.8))));
      const lines = Math.ceil(n / per);
      const pitch = f.width + 0.45;
      return {
        w: per * pitch,
        world: {
          objs: part.items.map(([k, v], i): Obj => {
            const line = Math.floor(i / per);
            const here = Math.min(per, n - line * per);
            return { key: `v:${k}`, shape: 'block', x: ((i % per) - (here - 1) / 2) * pitch, y: 0.5 + (lines - 1 - line) * 1.6, w: f.width, h: 0.95, label: short(bare(v), 16), sub: k, role: changed.has(k) ? 'changed' : 'idle', lift: changed.has(k) };
          }),
          links: [],
          tags: [],
          titles: [],
        },
      };
    }
  }
}
