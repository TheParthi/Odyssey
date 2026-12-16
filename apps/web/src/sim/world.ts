/**
 * A picture made of solid things: blocks, balls, rods and name tags, each with a key that
 * follows it from frame to frame. `WorldScene` draws it. Builders (structures, SQL, designs)
 * produce it; nothing here knows where a picture came from.
 */

import type { PropKind } from './props.js';

/** `derived` is a value the run worked out, as distinct from one it was given. */
export type Role = 'idle' | 'active' | 'changed' | 'done' | 'wait' | 'muted' | 'bad' | 'derived';
/** How a thing comes on stage and leaves it. */
export type Entrance = 'grow' | 'drop' | 'fromRight' | 'fromLeft';

export interface Obj {
  readonly key: string;
  /** `frame` is an open container: a floor with two posts. */
  readonly shape: 'block' | 'ball' | 'slab' | 'frame';
  /** Centre across; the foot for blocks and slabs, the centre for balls. */
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly w: number;
  readonly h: number;
  readonly d?: number;
  readonly label: string;
  /** Small text under the thing (an index, a name). */
  readonly sub?: string;
  /** Where the label goes. Tall pillars carry it on top. */
  readonly labelAt?: 'face' | 'top';
  readonly role: Role;
  /** Raised toward the viewer. */
  readonly lift?: boolean;
  readonly dim?: boolean;
  readonly enter?: Entrance;
  /** Drawn as this real thing instead of a plain block. Its label, if any, belongs to another block. */
  readonly prop?: PropKind;
}

export interface Link {
  readonly key: string;
  readonly from: string;
  readonly to: string;
  readonly directed: boolean;
  /** Height of the arc, in world units. */
  readonly bend?: number;
  readonly role: Role;
  readonly label?: string;
  readonly dim?: boolean;
  /** Drawn in front of what it passes, as a message in flight is. */
  readonly over?: boolean;
  /** Its label is read as part of the story, not as a mark on the side. */
  readonly big?: boolean;
}

export interface Tag {
  readonly key: string;
  readonly text: string;
  /** The object it points at. */
  readonly at: string;
  readonly row: number;
  readonly side: 'above' | 'below';
}

export interface Title {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly note?: string;
  /** The note stands under the text (the title is below its picture); otherwise the two stack upward, clear of it. */
  readonly under?: boolean;
  /** The widest it may be drawn, in world units: smaller text rather than an overlap. */
  readonly max?: number;
}

export interface World {
  readonly objs: ReadonlyArray<Obj>;
  readonly links: ReadonlyArray<Link>;
  readonly tags: ReadonlyArray<Tag>;
  readonly titles: ReadonlyArray<Title>;
}

export interface Bounds {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

export const EMPTY_WORLD: World = { objs: [], links: [], tags: [], titles: [] };

export interface Size {
  readonly w: number;
  readonly h: number;
}

/**
 * Places boxes of known size in rows, choosing the row width that lets everything be drawn
 * largest in a stage of the given shape. Returns each box's centre and bottom.
 */
export function flow(sizes: ReadonlyMap<string, Size>, aspect = 1.7, gap = 0.9): { at: Map<string, { x: number; y: number }>; bounds: Bounds } {
  const all = [...sizes];
  const total = all.reduce((a, [, s]) => a + s.w + gap, 0);
  const widest = Math.max(0, ...all.map(([, s]) => s.w));
  let best: { rows: Array<Array<[string, Size]>>; w: number; h: number; score: number } | null = null;
  for (let k = 1; k <= all.length; k++) {
    const limit = Math.max(total / k, widest);
    const rows: Array<Array<[string, Size]>> = [];
    let used = Infinity;
    for (const e of all) {
      if (used + e[1].w > limit + 0.01) {
        rows.push([]);
        used = 0;
      }
      rows[rows.length - 1]!.push(e);
      used += e[1].w + gap;
    }
    const w = Math.max(...rows.map((r) => r.reduce((a, [, s]) => a + s.w + gap, -gap)));
    const h = rows.reduce((a, r) => a + Math.max(...r.map(([, s]) => s.h)) + gap, -gap);
    const score = Math.min(aspect / w, 1 / h);
    if (best === null || score > best.score) best = { rows, w, h, score };
  }
  const at = new Map<string, { x: number; y: number }>();
  if (best === null) return { at, bounds: { x0: -1, x1: 1, y0: 0, y1: 1 } };
  let top = best.h;
  for (const row of best.rows) {
    const rowW = row.reduce((a, [, s]) => a + s.w + gap, -gap);
    const rowH = Math.max(...row.map(([, s]) => s.h));
    let x = -rowW / 2;
    for (const [key, s] of row) {
      at.set(key, { x: x + s.w / 2, y: top - rowH });
      x += s.w + gap;
    }
    top -= rowH + gap;
  }
  return { at, bounds: { x0: -best.w / 2, x1: best.w / 2, y0: 0, y1: best.h } };
}

/** The room a picture takes, names and pointers included. Null when there is nothing in it. */
export function extentOf(world: World): Bounds | null {
  let b: { x0: number; x1: number; y0: number; y1: number } | null = null;
  const take = (x0: number, x1: number, y0: number, y1: number): void => {
    b = b === null ? { x0, x1, y0, y1 } : { x0: Math.min(b.x0, x0), x1: Math.max(b.x1, x1), y0: Math.min(b.y0, y0), y1: Math.max(b.y1, y1) };
  };
  const at = new Map<string, Obj>();
  for (const o of world.objs) {
    at.set(o.key, o);
    const low = o.shape === 'ball' ? o.y - o.h / 2 : o.y;
    take(o.x - o.w / 2 - 0.2, o.x + o.w / 2 + 0.2, low - (o.sub === undefined ? 0.1 : 0.45), low + o.h + (o.labelAt === 'top' ? 0.5 : 0.1));
  }
  for (const t of world.titles) take(t.x - Math.min(1.6, t.text.length * 0.09), t.x + Math.min(1.6, t.text.length * 0.09), t.y - 0.3, t.y + (t.note === undefined || t.under === true ? 0.3 : 0.65));
  for (const g of world.tags) {
    const o = at.get(g.at);
    if (o === undefined) continue;
    const low = o.shape === 'ball' ? o.y - o.h / 2 : o.y;
    if (g.side === 'below') take(o.x - 0.5, o.x + 0.5, low - 0.95 - g.row * 0.45, low);
    else take(o.x - 0.5, o.x + 0.5, low + o.h, low + o.h + 1.1 + g.row * 0.45);
  }
  return b;
}

/** Two values must not fill the stage: a small picture is drawn at a normal size, with room round it. */
function atLeast(b: Bounds, w = 8, h = 3.6): Bounds {
  const dx = Math.max(0, w - (b.x1 - b.x0)) / 2;
  const dy = Math.max(0, h - (b.y1 - b.y0)) / 2;
  return { x0: b.x0 - dx, x1: b.x1 + dx, y0: b.y0 - dy, y1: b.y1 + dy };
}

/**
 * Where the camera looks at each step. It frames what is on stage during a stretch of steps, not
 * the widest moment of the whole run, and holds still inside a stretch: a new one starts only when
 * the picture has outgrown the frame or shrunk well inside it. Known before the run is played, so
 * a step looks the same whichever way it is reached.
 */
export function framing(worlds: ReadonlyArray<World>, whole: Bounds, least = 12, aspect = 1.7): Bounds[] {
  const join = (a: Bounds | null, b: Bounds | null): Bounds | null =>
    a === null ? b : b === null ? a : { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) };
  const room = (b: Bounds) => Math.max((b.x1 - b.x0) / aspect, b.y1 - b.y0, 3.2);
  const own = worlds.map(extentOf);
  const out: Bounds[] = [];
  let from = 0;
  while (from < worlds.length) {
    let all: Bounds | null = null;
    let tightest = Infinity;
    let to = from;
    for (; to < worlds.length; to++) {
      const b = own[to] ?? null;
      const next = join(all, b);
      const small = b === null ? tightest : Math.min(tightest, room(b));
      if (to - from >= least && next !== null && room(next) * 0.74 > small) break;
      all = next;
      tightest = small;
    }
    for (; from < to; from++) out.push(atLeast(all ?? whole));
  }
  return out;
}
