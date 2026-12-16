import type { ComponentKind, Design } from '@odyssey/engine-sysdesign';
import { PROP_HEIGHT, PROP_SIZE, type PropKind } from '../../../sim/props.js';
import type { View, ViewFrame } from '../../../sim/view.js';
import { holdFor } from '../../../sim/way.js';
import { extentOf, framing, type Bounds, type Link, type Obj, type Role, type World } from '../../../sim/world.js';
import { WorldScene } from '../../../sim/WorldScene.js';
import { layerDesign } from '../canvas/layout.js';
import { PART } from '../canvas/parts.js';
import type { Run, Solution, Step } from './types.js';

const W = 3.7;
/** Between columns: as far apart as the stage has room for, so that names and arrows stay clear of each other. */
const across = (columns: number, height: number) => Math.min(2.8, Math.max(0.6, (height * 1.95 - columns * W) / Math.max(1, columns - 1)));
const DOWN = 0.75;
const ROW = 0.58;
const PLATE = 0.68;
const NARROW_PX = 560;

/** What a part really is: some prompts file a worker under servers, or file storage under databases. */
export function kindOf(design: Design, sol: Solution, id: string): ComponentKind | null {
  const c = design.components.find((x) => x.id === id);
  if (c === undefined) return null;
  const prop = sol.parts[id]?.prop;
  return prop === 'worker' ? 'worker' : prop === 'disk' ? 'object-store' : c.kind;
}
export function propFor(design: Design, sol: Solution, id: string): PropKind {
  const kind = kindOf(design, sol, id);
  return sol.parts[id]?.prop ?? (kind === null ? 'server' : PART[kind].prop);
}

/** The parts in columns, from where a request enters to where it ends. Outsiders stand beside the part they talk to. */
export function columnsOf(design: Design, sol: Solution): string[][] {
  const cols = layerDesign(design).layers.map((l) => [...l]);
  for (const [id, p] of Object.entries(sol.parts)) {
    if (p.outsideAfter === undefined) continue;
    const at = cols.findIndex((c) => c.includes(p.outsideAfter!));
    // The second person stands with the first, at the entrance.
    const to = p.outsideAfter === design.entry ? at : at + 1;
    while (cols.length <= to) cols.push([]);
    cols[to]!.push(id);
  }
  return cols;
}

/** The part a step is about: the one that receives, or the one that works. */
export const focusOf = (step: Step): string => step.to ?? step.from;

/** One run of the finished design, as the simulation. The first picture is the whole design at rest. */
export function solutionView(design: Design, sol: Solution, run: Run): View {
  const name = (id: string) => sol.parts[id]?.name ?? id;
  const cols = columnsOf(design, sol);

  // Each part gets as much room as the most it ever shows in this run, so nothing moves.
  const room = new Map<string, number>();
  for (const h of [run.start, ...run.steps.map((s) => s.holds)]) for (const [id, rows] of Object.entries(h)) room.set(id, Math.max(room.get(id) ?? 0, rows.length));
  const heightOf = (id: string) => PROP_HEIGHT + 0.1 + PLATE + (room.get(id) ?? 0) * ROW;
  const at = new Map<string, { x: number; foot: number }>();
  const tall = (col: ReadonlyArray<string>) => col.reduce((a, id) => a + heightOf(id) + DOWN, -DOWN);
  const step = W + across(cols.length, Math.max(...cols.map(tall)));
  cols.forEach((col, i) => {
    const x = (i - (cols.length - 1) / 2) * step;
    let top = tall(col) / 2;
    for (const id of col) {
      at.set(id, { x, foot: top - PROP_HEIGHT });
      top -= heightOf(id) + DOWN;
    }
  });
  const columnOf = (id: string) => cols.findIndex((c) => c.includes(id));

  const used = new Set(run.steps.flatMap((s) => [s.from, ...(s.to === null ? [] : [s.to])]));
  for (const h of [run.start, ...run.steps.map((s) => s.holds)]) for (const id of Object.keys(h)) used.add(id);

  const held: Record<string, ReadonlyArray<string>> = { ...run.start };
  const frames: ViewFrame[] = [];
  const worlds: World[] = [];
  const pairs: string[][] = [];

  const draw = (step: Step | null, before: Readonly<Record<string, ReadonlyArray<string>>>): void => {
    const objs: Obj[] = [];
    for (const [id, p] of at) {
      const prop = propFor(design, sol, id);
      const size = PROP_SIZE[prop];
      const isFrom = step?.from === id;
      const isTo = step?.to === id;
      const working = step !== null && ((isFrom && step.to === null) || isTo);
      const role: Role = working ? (step.bad ? 'bad' : 'active') : isFrom ? 'wait' : 'idle';
      const dim = step !== null && !used.has(id) ? { dim: true } : {};
      objs.push({ key: `${id}@`, shape: 'block', x: p.x, y: p.foot, w: size.w, h: PROP_HEIGHT, d: size.d, label: '', role: 'idle', prop, ...dim });
      objs.push({ key: id, shape: 'block', x: p.x, y: p.foot - 0.1 - PLATE, w: W, h: PLATE, d: 0.7, label: name(id), role, ...dim });
      (held[id] ?? []).forEach((text, n) => {
        const fresh = step !== null && !(before[id] ?? []).includes(text);
        objs.push({ key: `${id}=${String(n)}`, shape: 'block', x: p.x, y: p.foot - 0.1 - PLATE - (n + 1) * ROW, w: W - 0.12, h: ROW - 0.05, d: 0.36, label: text, role: fresh ? 'changed' : 'muted', lift: fresh });
      });
    }
    const links: Link[] = design.links.filter((l) => step === null || step.to === null || !((l.from === step.from && l.to === step.to) || (l.to === step.from && l.from === step.to))).map((l): Link => ({ key: `${l.from}>${l.to}`, from: `${l.from}@`, to: `${l.to}@`, directed: step === null, bend: 0, role: 'muted', ...(step === null ? {} : { dim: true }) }));
    if (step !== null && step.to !== null) {
      const span = Math.abs(columnOf(step.from) - columnOf(step.to));
      const a = at.get(step.from)!;
      const b = at.get(step.to)!;
      // Beside each other: nearly straight. Past others: high enough to clear what is between. In one column: straight.
      const bend = span === 0 ? 0 : span === 1 ? 0.15 : Math.abs(a.foot - b.foot) > 1.5 ? 0.35 : 0.75 * span;
      links.push({ key: 'now', from: `${step.from}@`, to: `${step.to}@`, directed: true, over: true, big: true, bend, role: step.bad ? 'bad' : 'active', label: step.carries });
    }
    const titles = step !== null && step.to === null ? [{ key: 'alone', x: at.get(step.from)!.x, y: at.get(step.from)!.foot + PROP_HEIGHT + 0.3, text: step.carries }] : [];
    worlds.push({ objs, links, tags: [], titles });
  };

  draw(null, held);
  pairs.push([design.entry]);
  const opening = { what: run.about, why: 'This is the whole design. Press Play, or step through it.', next: '' };
  frames.push({ line: -1, vars: [], word: 'The start', stats: [], pointers: [], mark: 'pass', caption: opening, summary: `The design: ${[...at.keys()].map(name).join(', ')}.`, hold: holdFor(opening.what, opening.why) });
  for (const step of run.steps) {
    const before = { ...held };
    Object.assign(held, step.holds);
    draw(step, before);
    pairs.push(step.to === null ? [step.from] : [step.from, step.to]);
    const shown = Object.entries(held).filter(([, r]) => r.length > 0).map(([id, r]) => `${name(id)} has ${r.join(', ')}`);
    frames.push({
      line: -1,
      vars: [],
      word: step.bad ? 'Trouble' : step.to === null ? 'Working' : 'Sending',
      stats: [],
      pointers: [],
      mark: step.bad ? 'swap' : null,
      caption: { what: step.what, why: step.why, next: '' },
      summary: `${step.to === null ? `${name(step.from)}: ${step.carries}` : `${name(step.from)} to ${name(step.to)}: ${step.carries}`}. ${shown.join('. ')}${shown.length > 0 ? '.' : ''}`,
      hold: holdFor(step.what, step.why),
    });
  }

  const wide = framing(worlds, extentOf(worlds[0]!) ?? { x0: -1, x1: 1, y0: 0, y1: 1 }, worlds.length + 1);
  /** On a phone: only the two that are talking. */
  const close = worlds.map((w, i): Bounds => {
    const keys = pairs[i]!;
    if (i === 0) return wide[0]!;
    return extentOf({ objs: w.objs.filter((o) => keys.some((k) => o.key === k || o.key === `${k}@` || o.key.startsWith(`${k}=`))), links: [], tags: [], titles: w.titles }) ?? wide[i]!;
  });
  return {
    frames,
    legend: [['compare', 'Working now'], ['read', 'Sending'], ['swap', 'Just changed'], ['bad', 'Trouble']],
    scene: (canvas) => {
      const width = canvas.getBoundingClientRect().width || canvas.clientWidth || 1024;
      const views = width < NARROW_PX ? close : wide;
      const scene = new WorldScene(canvas, views[0]!);
      return { show: (n, ms) => scene.setWorld(worlds[n]!, ms, views[n]!), refreshTheme: () => scene.refreshTheme(), destroy: () => scene.destroy() };
    },
  };
}
