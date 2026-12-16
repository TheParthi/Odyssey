import type { LearnerStep } from '@odyssey/learner-js';
import { mapSystem, type SysNode, type SysStep, type SystemMap } from './systemMap.js';
import { PROP_HEIGHT, PROP_JOB, PROP_SIZE, propOf, type PropKind } from './props.js';
import type { View, ViewFrame } from './view.js';
import { framing, type Bounds, type Link, type Obj, type Role, type World } from './world.js';
import { WorldScene } from './WorldScene.js';

/**
 * The system itself, as the run walks it: every component drawn as the real thing it is (a rack of
 * servers, a database) over a plate with its name and the share of time it is up, a chain drawn left to right, redundant copies stacked between a split and a join,
 * every group standing in its own frame under its name.
 *
 * The block the code is on is lit; a group whose call is still open waits; and when a call comes
 * back, the number it gave back is set down under its block. Which block that is, and what the
 * number is, are read from the recorded run by `mapSystem` — this file only places and words them.
 */

const BLOCK_W = 2.5;
const BLOCK_H = 0.66;
/** The real thing standing on each name plate. */
const ART_H = PROP_HEIGHT;
/** The number under a component and beside a group's name. As tall as it needs to be for its text to match the names. */
const CHIP_W = 1.9;
const CHIP_H = 0.6;
const CELL_H = ART_H + 0.08 + BLOCK_H + 0.12 + CHIP_H;
const GAP_X = 1.0;
const GAP_Y = 0.5;
const PAD = 0.45;
/** Room over a group's parts for its name plate and its number. */
const HEAD = 1.05;
/** Clear floor under a group's lowest part. */
const SILL = 0.3;
/** Room before and after redundant copies for the split and the join. */
const FORK = 0.8;
const PLATE_H = 0.6;
/** Narrower than this, the whole system cannot be read at once, so the camera stays close to the block the step is about. */
const NARROW_PX = 560;
/** The least the close camera shows, in world units: wide enough for a block, its number and its neighbours' edges. */
const CLOSE = { w: 8.4, h: 5 } as const;

const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
/** A share of time as the run gave it, without the noise of binary fractions. */
export const shown = (text: string): string => {
  const n = Number(text);
  return Number.isFinite(n) ? String(Number(n.toFixed(6))) : text;
};
const percent = (text: string): string => `${String(Number((Number(text) * 100).toFixed(4)))}%`;
const count = (n: number) => `${String(n)} ${n === 1 ? 'part' : 'parts'}`;
const plateText = (n: SysNode) => `${cut(n.block.name, 16)}: ${n.block.kind === 'series' ? 'in a row' : 'side by side'}`;
const plateW = (n: SysNode) => Math.max(2.6, plateText(n).length * 0.17 + 0.5);

export interface Placed {
  readonly objs: ReadonlyArray<Obj>;
  readonly links: ReadonlyArray<Omit<Link, 'role'>>;
  readonly inOf: ReadonlyMap<string, string>;
  readonly bounds: Bounds;
  /** The room each block or group takes. */
  readonly boxOf: ReadonlyMap<string, Bounds>;
}
/** Which block a step is about, and in what way. The picture and the sentence are both made from this. */
export interface Focus {
  readonly id: string | null;
  readonly kind: 'ready' | 'enter' | 'back' | 'still' | 'end' | 'stopped';
}

/**
 * Where everything stands: a chain runs left to right and redundant copies are stacked.
 * Roles and numbers are added for each step by `worldAt`.
 */
export function place(root: SysNode): Placed {
  const sizes = new Map<string, { w: number; h: number }>();
  const across = (n: SysNode) => n.block.kind === 'series';
  const sizeOf = (n: SysNode): { w: number; h: number } => {
    const kids = n.children.map(sizeOf);
    let s: { w: number; h: number };
    if (n.block.kind === 'component') s = { w: BLOCK_W, h: CELL_H };
    else {
      const row = across(n);
      let w = kids.length === 0 ? BLOCK_W : row ? kids.reduce((a, k) => a + k.w, 0) + GAP_X * (kids.length - 1) : Math.max(...kids.map((k) => k.w));
      const h = kids.length === 0 ? BLOCK_H : row ? Math.max(...kids.map((k) => k.h)) : kids.reduce((a, k) => a + k.h, 0) + GAP_Y * (kids.length - 1);
      // The split and the join stand before and after the copies, along the way a request travels.
      if (n.block.kind === 'parallel' && kids.length > 0) w += 2 * FORK;
      w = Math.max(w, plateW(n) + 0.2 + CHIP_W) + 2 * PAD;
      s = { w, h: h + HEAD + SILL };
    }
    sizes.set(n.id, s);
    return s;
  };
  const whole = sizeOf(root);
  const objs: Obj[] = [];
  const links: Array<Omit<Link, 'role'>> = [];
  const inOf = new Map<string, string>();
  const outOf = new Map<string, string>();
  const boxOf = new Map<string, Bounds>();
  const wire = (from: string, to: string) => links.push({ key: `${from}>${to}`, from, to, directed: true });

  const put = (n: SysNode, left: number, top: number): void => {
    const s = sizes.get(n.id)!;
    const x = left + s.w / 2;
    boxOf.set(n.id, { x0: left, x1: left + s.w, y0: top - s.h, y1: top });
    if (n.block.kind === 'component') {
      const prop = propOf(n.block.name);
      objs.push({ key: `${n.id}@`, shape: 'block', x, y: top - ART_H, ...PROP_SIZE[prop], h: ART_H, label: '', role: 'idle', prop });
      objs.push({ key: n.id, shape: 'block', x, y: top - ART_H - 0.08 - BLOCK_H, w: BLOCK_W, h: BLOCK_H, label: cut(n.block.name, 18), role: 'idle' });
      objs.push({ key: `${n.id}=`, shape: 'block', x, y: top - CELL_H, w: CHIP_W, h: CHIP_H, d: 0.36, label: `up ${shown(String(n.block.availability))}`, role: 'muted' });
      inOf.set(n.id, `${n.id}@`);
      outOf.set(n.id, `${n.id}@`);
      return;
    }
    const floor = top - s.h;
    const pw = plateW(n);
    const head = top - 0.2 - PLATE_H;
    objs.push({ key: `${n.id}#`, shape: 'frame', x, y: floor, w: s.w - 0.3, h: s.h - HEAD + 0.25, d: 0.7, label: '', role: 'idle' });
    objs.push({ key: n.id, shape: 'block', x: x - (0.2 + CHIP_W) / 2, y: head, w: pw, h: PLATE_H, d: 0.4, label: plateText(n), role: 'idle' });
    objs.push({ key: `${n.id}=`, shape: 'block', x: x + (0.2 + pw) / 2, y: head, w: CHIP_W, h: CHIP_H, d: 0.36, label: '', role: 'derived' });
    if (n.children.length === 0) {
      inOf.set(n.id, n.id);
      outOf.set(n.id, n.id);
      return;
    }
    const forked = n.block.kind === 'parallel';
    const area = {
      left: left + PAD + (forked ? FORK : 0),
      top: top - HEAD,
      w: s.w - 2 * PAD - (forked ? 2 * FORK : 0),
      h: s.h - HEAD - SILL,
    };
    if (across(n)) {
      const used = n.children.reduce((a, c) => a + sizes.get(c.id)!.w, 0) + GAP_X * (n.children.length - 1);
      let at = area.left + (area.w - used) / 2;
      for (const c of n.children) {
        const cs = sizes.get(c.id)!;
        put(c, at, area.top - (area.h - cs.h) / 2);
        at += cs.w + GAP_X;
      }
    } else {
      let y = area.top;
      for (const c of n.children) {
        const cs = sizes.get(c.id)!;
        put(c, area.left + (area.w - cs.w) / 2, y);
        y -= cs.h + GAP_Y;
      }
    }
    if (!forked) {
      n.children.forEach((c, i) => i > 0 && wire(outOf.get(n.children[i - 1]!.id)!, inOf.get(c.id)!));
      inOf.set(n.id, inOf.get(n.children[0]!.id)!);
      outOf.set(n.id, outOf.get(n.children.at(-1)!.id)!);
      return;
    }
    const [split, join] = [`${n.id}<`, `${n.id}>`];
    const ball = (key: string, bx: number, by: number) => objs.push({ key, shape: 'ball', x: bx, y: by, w: 0.36, h: 0.36, label: '', role: 'idle' });
    ball(split, left + PAD + 0.3, area.top - area.h / 2);
    ball(join, left + s.w - PAD - 0.3, area.top - area.h / 2);
    for (const c of n.children) {
      wire(split, inOf.get(c.id)!);
      wire(outOf.get(c.id)!, join);
    }
    inOf.set(n.id, split);
    outOf.set(n.id, join);
  };
  put(root, -whole.w / 2, whole.h);
  // Where a request comes in and where its answer leaves.
  const door = (key: string, label: string, dx: number, beside: string, prop: PropKind) => {
    // Level with the part it joins, so the request walks straight in.
    const o = objs.find((q) => q.key === beside)!;
    const mid = o.shape === 'ball' ? o.y : o.y + o.h / 2;
    objs.push({ key: `${key}@`, shape: 'block', x: dx, y: mid - ART_H / 2, ...PROP_SIZE[prop], h: ART_H, label: '', role: 'idle', prop });
    objs.push({ key, shape: 'block', x: dx, y: mid - ART_H / 2 - 0.08 - CHIP_H, w: 1.9, h: CHIP_H, d: 0.36, label, role: 'idle' });
  };
  door('in', 'request', -whole.w / 2 - 1.9, inOf.get(root.id)!, 'asking');
  door('out', 'answer', whole.w / 2 + 1.9, outOf.get(root.id)!, 'answered');
  wire('in@', inOf.get(root.id)!);
  wire(outOf.get(root.id)!, 'out@');
  return { objs, links, inOf, boxOf, bounds: { x0: -whole.w / 2 - 3.1, x1: whole.w / 2 + 3.1, y0: -0.4, y1: whole.h + 0.4 } };
}

/**
 * Where a close camera looks for a step: at the block the step is about, with its number and the
 * edges of its neighbours; at a whole group when the group is small enough to read; at a large
 * group's name and number. Before the code has reached any block, at the whole system's name.
 */
export function closeView(p: Placed, focus: Focus): Bounds {
  const box = p.boxOf.get(focus.id ?? 'r');
  if (box === undefined) return p.bounds;
  const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
  const fits = w <= CLOSE.w + 2.2 && h <= CLOSE.h + 1.4;
  // A group too large to read whole is shown at its name plate, where its number is set down.
  const cx = (box.x0 + box.x1) / 2;
  const cy = fits ? (box.y0 + box.y1) / 2 : box.y1 - CLOSE.h / 2 + 0.3;
  const [vw, vh] = fits ? [Math.max(w + 0.8, CLOSE.w), Math.max(h + 0.6, CLOSE.h)] : [CLOSE.w, CLOSE.h];
  return { x0: cx - vw / 2, x1: cx + vw / 2, y0: cy - vh / 2, y1: cy + vh / 2 };
}

/** What each step is about. A step on which a call came back is about that call, even when the code has already moved on. */
export function focusOf(map: SystemMap, end: { readonly finished: boolean }): Focus[] {
  const out: Focus[] = [];
  /** A block the code went into on a step that was told as something coming back. */
  let owed: string | null = null;
  map.steps.forEach((s, i) => {
    let f: Focus;
    if (s.failed !== null) f = { id: s.failed, kind: 'stopped' };
    else if (end.finished && i === map.steps.length - 1) f = { id: map.root.id, kind: 'end' };
    else if (s.returned.length > 0) f = { id: s.returned.at(-1)!, kind: 'back' };
    else if (s.entered.length > 0) f = { id: s.entered.at(-1)!, kind: 'enter' };
    else if (s.active !== null && s.active === owed) f = { id: s.active, kind: 'enter' };
    else f = s.active === null ? { id: null, kind: 'ready' } : { id: s.active, kind: 'still' };
    owed = f.kind === 'back' && s.entered.length > 0 ? s.entered.at(-1)! : null;
    out.push(f);
  });
  return out;
}

export function worldAt(p: Placed, s: SysStep, focus: Focus): World {
  const waiting = new Set([...s.waiting, ...(s.active === null ? [] : [s.active])]);
  const role = (id: string): Role => (id === focus.id ? (focus.kind === 'stopped' ? 'bad' : 'changed') : waiting.has(id) && id !== s.active ? 'wait' : 'idle');
  const objs: Obj[] = [];
  for (const o of p.objs) {
    if (o.key.endsWith('=')) {
      const id = o.key.slice(0, -1);
      if (s.values.has(id)) {
        // The number a call gave back: set down only once that call has come back.
        const v = s.values.get(id) ?? null;
        objs.push({ ...o, label: v === null ? 'done' : shown(v), role: v === null ? 'muted' : 'derived', lift: focus.kind === 'back' && focus.id === id });
      } else if (o.label !== '') objs.push(o);
    } else if (o.key.endsWith('@')) objs.push({ ...o, role: role(o.key.slice(0, -1)), lift: o.key === `${focus.id ?? ''}@` });
    else if (o.shape === 'block' && o.key !== 'in' && o.key !== 'out') objs.push({ ...o, role: role(o.key), lift: o.key === focus.id });
    else objs.push(o);
  }
  const reach = focus.id === null ? undefined : p.inOf.get(focus.id);
  const links = p.links.map((l): Link => ({ ...l, role: reach !== undefined && l.to === reach && focus.kind !== 'back' && focus.kind !== 'end' ? 'changed' : 'idle' }));
  return { objs, links, tags: [], titles: [] };
}

/** The arithmetic behind a group's number, said only when the run's own numbers bear it out. */
function sum(n: SysNode, value: string, parts: ReadonlyArray<string | null>): string {
  if (parts.length === 0 || parts.some((p) => p === null)) return '';
  const a = parts.map((p) => Number(p));
  const near = (x: number) => Math.abs(x - Number(value)) <= 1e-9;
  if (n.block.kind === 'series') {
    return near(a.reduce((x, y) => x * y, 1)) ? `${a.map((x) => shown(String(x))).join(' × ')} = ${shown(value)}.` : '';
  }
  const down = a.reduce((x, y) => x * (1 - y), 1);
  return near(1 - down) ? `Down: ${a.map((x) => shown(String(1 - x))).join(' × ')} = ${shown(String(down))}. Up: 1 − ${shown(String(down))} = ${shown(value)}.` : '';
}

function tell(map: SystemMap, i: number, focus: Focus, generic: ViewFrame | undefined): Pick<ViewFrame, 'word' | 'caption' | 'mark'> {
  const s = map.steps[i]!;
  const node = (id: string) => map.nodes.find((n) => n.id === id)!;
  const named = (n: SysNode) => n.block.name;
  const said = (word: string, what: string, why = '', mark: ViewFrame['mark'] = null) => ({ word, caption: { what, why, next: '' }, mark });
  if (focus.id === null) return said('Working', 'The code is getting ready.', generic === undefined || generic.word === 'Finished' ? '' : generic.caption.what);
  const n = node(focus.id);
  switch (focus.kind) {
    case 'stopped':
      return said('Stopped', `The code stopped here, on ${named(n)}.`, 'Nothing after this point ran, so nothing more is drawn.');
    case 'end': {
      const v = s.values.get(n.id) ?? null;
      if (v === null) return said('Finished', `Finished. Every block of ${named(n)} has been worked out.`);
      const minutes = (1 - Number(v)) * 365 * 24 * 60;
      return said('Finished', `Finished. ${named(n)}, the whole system, is up ${shown(v)} of the time (${percent(v)}).`, `That leaves about ${minutes >= 100 ? String(Math.round(minutes)) : String(Number(minutes.toFixed(1)))} minutes down in a year.`, 'pass');
    }
    case 'back': {
      const v = s.values.get(n.id) ?? null;
      // The code has often gone straight on to the next block: say so, after what came back.
      const on = s.entered.length > 0 ? `Next the code goes to ${named(node(s.entered.at(-1)!))}.` : '';
      if (v === null) return said('Gave back', `${named(n)} is finished. The run does not show the number it gave back.`, on, 'swap');
      if (n.block.kind === 'component') return said('Gave back', `${named(n)} gives back ${shown(v)}.`, `One part on its own: its number is the answer. ${on}`.trim(), 'swap');
      const k = n.children.length;
      const why = sum(n, v, n.children.map((c) => s.values.get(c.id) ?? null));
      return n.block.kind === 'series'
        ? said('Gave back', `${named(n)}: ${count(k)} in a row. ${k === 1 ? 'It' : k === 2 ? 'Both' : `All ${String(k)}`} must be up → ${shown(v)}`, why === '' ? on : why, 'swap')
        : said('Gave back', `${named(n)}: ${count(k)} side by side. Down only if ${k === 1 ? 'it is' : k === 2 ? 'both are' : `all ${String(k)} are`} down → ${shown(v)}`, why === '' ? on : why, 'swap');
    }
    case 'enter': {
      if (n.block.kind === 'component') return said('Looking', `Looking at ${named(n)}: one part, up ${shown(String(n.block.availability))} of the time (${percent(String(n.block.availability))}).`, PROP_JOB[propOf(n.block.name)] ?? (/^(app|web|api)\b/i.test(n.block.name) ? 'A computer that runs the app.' : ''));
      const k = n.children.length;
      return n.block.kind === 'series'
        ? said('Opening', `Opening ${named(n)}: ${count(k)} in a row.`, 'In a row, a request must pass through every part, so every part must be up.')
        : said('Opening', `Opening ${named(n)}: ${count(k)} side by side.`, 'Side by side, a request needs only one of them, so the group is down only when all are down.');
    }
    default:
      return said('Working', `Still on ${named(n)}.`, generic === undefined || generic.word === 'Finished' ? '' : generic.caption.what);
  }
}

/**
 * The system picture of a run, or null when the run is not a walk over a block diagram (see
 * `mapSystem`). `generic` is the picture the run would otherwise get: its lines and variables
 * are kept, step for step.
 */
export function systemView(input: unknown, source: string, steps: ReadonlyArray<LearnerStep>, generic: View, end: { readonly finished: boolean; readonly answer?: unknown; readonly stopped?: boolean; readonly gave?: ReadonlyMap<number, string> }): View | null {
  if (generic.frames.length !== steps.length) return null;
  const map = mapSystem(input, source, steps, end);
  if (map === null) return null;
  const focus = focusOf(map, end);
  const placed = place(map.root);
  const worlds = map.steps.map((s, i) => worldAt(placed, s, focus[i]!));
  const whole = framing(worlds, placed.bounds, steps.length + 1);
  const told = map.steps.map((_, i) => tell(map, i, focus[i]!, generic.frames[i]));
  const name = (id: string) => map.nodes.find((n) => n.id === id)!.block.name;
  const frames = map.steps.map((s, i): ViewFrame => {
    const g = generic.frames[i]!;
    const next = told[i + 1];
    const done = [...s.values].map(([id, v]) => `${name(id)} ${v === null ? 'done' : shown(v)}`);
    return {
      line: g.line,
      ...(g.lines === undefined ? {} : { lines: g.lines }),
      vars: g.vars,
      word: told[i]!.word,
      stats: [['Done', `${String(s.values.size)} of ${String(map.nodes.length)}`]],
      pointers: [],
      mark: told[i]!.mark,
      caption: { ...told[i]!.caption, next: next !== undefined && next.word !== 'Working' && next.word !== 'Finished' ? `Next: ${next.caption.what}` : '' },
      summary: `The system ${name(map.root.id)}, ${String(map.nodes.length)} ${map.nodes.length === 1 ? 'block' : 'blocks'}. ${s.active === null ? '' : `The code is on ${name(s.active)}. `}${done.length === 0 ? 'No block has a number yet.' : `Worked out so far: ${cut(done.join(', '), 240)}.`}`,
    };
  });
  return {
    frames,
    legend: [
      ['look', 'Looking here'],
      ['read', 'Waiting for its parts'],
      ['derived', 'Number it gave back'],
      ...(end.stopped === true ? ([['bad', 'Stopped here']] as const) : []),
    ],
    scene: (canvas) => {
      // A wide stage shows the whole system and holds still; a narrow one follows the step. The width is asked once, when the scene is made.
      const width = canvas.getBoundingClientRect().width || canvas.clientWidth || (typeof innerWidth === 'number' ? innerWidth : 1024);
      const views = width < NARROW_PX ? focus.map((f) => closeView(placed, f)) : whole;
      const w = new WorldScene(canvas, placed.bounds);
      return { show: (at, ms) => w.setWorld(worlds[at]!, ms, views[at]!), refreshTheme: () => w.refreshTheme(), destroy: () => w.destroy() };
    },
  };
}
