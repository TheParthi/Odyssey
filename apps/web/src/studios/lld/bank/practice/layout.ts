import type { ClassDiagram, DiagramEdge, DiagramNode } from '@odyssey/engine-lld';

/**
 * A deterministic layered layout for the learner's class diagram. No layout library: the same
 * code always gives the same picture, and every rule here can be checked by hand.
 *
 * - Layers: a parent sits above the classes that extend it; a holder or creator sits above what it
 *   holds or creates. Arcs that would close a cycle are kept as edges but ignored for layering.
 * - A class's layer is the longest chain of such arcs above it.
 * - Within a layer, classes are ordered by the mean position of the classes above them that point
 *   at them, then by where they are declared.
 * - Boxes are sized from their text in a monospace face, so the text fits without measuring.
 */

export const CHAR_W = 7.4; // width of one character of 12px IBM Plex Mono, rounded up
export const LINE_H = 16;
const TITLE_H = 22;
const PAD = 8;
const MIN_W = 96;
const MAX_CHARS = 34;
const MAX_MEMBERS = 6;
const GAP_X = 40;
const GAP_Y = 96;
const MARGIN = 16;
/** Labels sit two-thirds of the way along an edge, nearer the target, so edges fanning out of one class spread their labels apart. */
const LABEL_AT = 0.68;

export interface Box {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly title: string;
  readonly stereotype: string | null;
  readonly fields: ReadonlyArray<string>;
  readonly methods: ReadonlyArray<string>;
  /** y of the line between the field and method compartments. */
  readonly divider: number;
}

export interface Placed {
  readonly edge: DiagramEdge;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  /** A loop drawn beside the box, for a class that holds its own kind. */
  readonly self: boolean;
  readonly lx: number;
  readonly ly: number;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly boxes: ReadonlyArray<Box>;
  readonly edges: ReadonlyArray<Placed>;
}

export const fit = (s: string, max = MAX_CHARS): string => (s.length <= max ? s : `${s.slice(0, max - 1)}…`);

function members(node: DiagramNode): { fields: string[]; methods: string[] } {
  const more = (n: number) => (n > 0 ? [`+ ${String(n)} more`] : []);
  const fs = node.fields.map((f) => `${f.isPrivate ? '-' : '+'} ${f.name}${f.holds === null ? '' : `: ${f.holds}`}`);
  const ms = node.methods.map((m) => `${m.isPrivate ? '-' : '+'} ${m.isStatic ? 'static ' : ''}${m.kind === 'constructor' ? 'constructor' : m.name}()`);
  return {
    fields: [...fs.slice(0, MAX_MEMBERS), ...more(fs.length - MAX_MEMBERS)].map((x) => fit(x)),
    methods: [...ms.slice(0, MAX_MEMBERS), ...more(ms.length - MAX_MEMBERS)].map((x) => fit(x)),
  };
}

/** The arcs used for layering, upper → lower, with cycles broken in a fixed order. */
function layeringArcs(names: ReadonlyArray<string>, edges: ReadonlyArray<DiagramEdge>): Map<string, string[]> {
  const down = new Map<string, string[]>(names.map((n) => [n, []]));
  const reaches = (from: string, to: string): boolean => {
    const seen = new Set<string>();
    const stack = [from];
    while (stack.length > 0) {
      const x = stack.pop() as string;
      if (x === to) return true;
      if (seen.has(x)) continue;
      seen.add(x);
      stack.push(...(down.get(x) ?? []));
    }
    return false;
  };
  const rank: Record<DiagramEdge['kind'], number> = { extends: 0, implements: 0, has: 1, creates: 2 };
  const ordered = [...edges].sort((a, b) => rank[a.kind] - rank[b.kind]);
  for (const e of ordered) {
    const [u, v] = e.kind === 'extends' || e.kind === 'implements' ? [e.to, e.from] : [e.from, e.to];
    if (u === v || !down.has(u) || !down.has(v)) continue;
    if ((down.get(u) ?? []).includes(v) || reaches(v, u)) continue;
    down.get(u)?.push(v);
  }
  return down;
}

/** Where the line from the centre of `b` towards (tx, ty) leaves the box. */
function clip(b: Box, tx: number, ty: number): [number, number] {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const sx = dx === 0 ? Infinity : b.w / 2 / Math.abs(dx);
  const sy = dy === 0 ? Infinity : b.h / 2 / Math.abs(dy);
  const s = Math.min(sx, sy);
  return [cx + dx * s, cy + dy * s];
}

export function layoutDiagram(diagram: ClassDiagram): Layout {
  const nodes = [...diagram.nodes].sort((a, b) => a.line - b.line || a.name.localeCompare(b.name));
  const names = nodes.map((n) => n.name);
  const down = layeringArcs(names, diagram.edges);

  // Longest path from the top: a Kahn walk over the (acyclic) layering arcs.
  const indeg = new Map<string, number>(names.map((n) => [n, 0]));
  for (const vs of down.values()) for (const v of vs) indeg.set(v, (indeg.get(v) ?? 0) + 1);
  const layer = new Map<string, number>(names.map((n) => [n, 0]));
  const queue = names.filter((n) => indeg.get(n) === 0);
  while (queue.length > 0) {
    const u = queue.shift() as string;
    for (const v of down.get(u) ?? []) {
      layer.set(v, Math.max(layer.get(v) ?? 0, (layer.get(u) ?? 0) + 1));
      indeg.set(v, (indeg.get(v) ?? 0) - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }

  const rows: string[][] = [];
  for (const n of names) {
    const l = layer.get(n) ?? 0;
    (rows[l] ??= []).push(n);
  }
  const pos = new Map<string, number>();
  const declared = new Map(names.map((n, i) => [n, i]));
  rows.forEach((row, li) => {
    if (li > 0) {
      const above = (n: string) => names.filter((u) => (down.get(u) ?? []).includes(n) && pos.has(u)).map((u) => pos.get(u) as number);
      const key = (n: string) => {
        const a = above(n);
        return a.length === 0 ? Infinity : a.reduce((s, x) => s + x, 0) / a.length;
      };
      row.sort((a, b) => key(a) - key(b) || (declared.get(a) ?? 0) - (declared.get(b) ?? 0));
    }
    row.forEach((n, i) => pos.set(n, i));
  });

  const sized = new Map<string, Omit<Box, 'x' | 'y'>>();
  for (const n of nodes) {
    const { fields, methods } = members(n);
    const stereotype = n.kind === 'class' ? null : `«${n.kind}»`;
    const title = fit(n.name);
    const chars = Math.max(title.length, stereotype?.length ?? 0, ...fields.map((x) => x.length), ...methods.map((x) => x.length));
    const w = Math.max(MIN_W, Math.ceil(PAD * 2 + chars * CHAR_W));
    const head = TITLE_H + (stereotype === null ? 0 : LINE_H);
    const fh = Math.max(1, fields.length) * LINE_H;
    const mh = Math.max(1, methods.length) * LINE_H;
    sized.set(n.name, { name: n.name, w, h: head + PAD + fh + PAD + mh + PAD, title, stereotype, fields, methods, divider: head + PAD + fh + PAD / 2 });
  }

  const rowW = rows.map((row) => row.reduce((s, n) => s + (sized.get(n)?.w ?? 0), 0) + GAP_X * Math.max(0, row.length - 1));
  const width = Math.max(MIN_W, ...rowW) + MARGIN * 2;
  const boxes: Box[] = [];
  let y = MARGIN;
  rows.forEach((row, li) => {
    let x = MARGIN + (width - MARGIN * 2 - (rowW[li] ?? 0)) / 2;
    const rowH = Math.max(...row.map((n) => sized.get(n)?.h ?? 0));
    for (const n of row) {
      const s = sized.get(n);
      if (s === undefined) continue;
      boxes.push({ ...s, x: Math.round(x), y, divider: y + s.divider });
      x += s.w + GAP_X;
    }
    y += rowH + GAP_Y;
  });
  const height = Math.max(y - GAP_Y + MARGIN, MARGIN * 2);
  const boxOf = new Map(boxes.map((b) => [b.name, b]));

  // Parallel edges between one pair are spread apart so their labels do not sit on each other.
  const pairKey = (e: DiagramEdge) => [e.from, e.to].sort().join('|');
  const pairs = new Map<string, DiagramEdge[]>();
  for (const e of diagram.edges) pairs.set(pairKey(e), [...(pairs.get(pairKey(e)) ?? []), e]);

  const placed: Placed[] = [];
  for (const e of diagram.edges) {
    const a = boxOf.get(e.from);
    const b = boxOf.get(e.to);
    if (a === undefined || b === undefined) continue;
    const group = pairs.get(pairKey(e)) ?? [e];
    const k = group.indexOf(e) - (group.length - 1) / 2;
    if (a === b) {
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 3 + k * 12;
      placed.push({ edge: e, x1, y1, x2: x1, y2: y1 + 24, self: true, lx: x1 + 30, ly: y1 + 12 });
      continue;
    }
    const [x1, y1] = clip(a, b.x + b.w / 2, b.y + b.h / 2);
    const [x2, y2] = clip(b, a.x + a.w / 2, a.y + a.h / 2);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ox = (-(y2 - y1) / len) * k * 14;
    const oy = ((x2 - x1) / len) * k * 14;
    placed.push({ edge: e, x1: x1 + ox, y1: y1 + oy, x2: x2 + ox, y2: y2 + oy, self: false, lx: x1 + (x2 - x1) * LABEL_AT + ox, ly: y1 + (y2 - y1) * LABEL_AT + oy });
  }
  // A self loop sticks out to the right; make room for it and its label.
  const extra = placed.some((p) => p.self) ? 160 : 0;
  return { width: Math.ceil(width + extra), height: Math.ceil(height), boxes, edges: placed };
}
