import type { CallStackView, Viz } from '@odyssey/engine-dsa/algo';
import { CALLS_SHOWN, bare, callText, drawPart, isNumber, newFacts, placeGraph, short, signsOf, widthOf, type Part, type PartFacts } from './parts.js';
import { callTrees, drawSubjects, dryRuns, isWhole, readsDigits } from './subjects.js';
import { narrate } from './tell.js';
import { EMPTY_WORLD, flow, type Bounds, type Link, type Obj, type Tag, type Title, type World } from './world.js';

/**
 * Pictures of a recorded run for every structure that is not just a row of numbers.
 *
 * The engine's recorder already says, for each step, which structures the code held (a `Viz`),
 * in all four languages. This module gives their parts an identity that lasts, a place to stand,
 * and a sentence for what each line did. What the recorder did not see is not drawn.
 */

export interface StructStep {
  readonly line: number;
  readonly vars: ReadonlyArray<readonly [string, string]>;
  /** What the code held just before this line ran. */
  readonly viz: Viz | null;
  readonly stack?: CallStackView;
  /** Set on the first step after a call came back with a value. */
  readonly returned?: { readonly func: string; readonly value: string };
}

export interface StructFrame {
  readonly index: number;
  readonly line: number;
  readonly vars: ReadonlyArray<{ readonly name: string; readonly text: string; readonly changed: boolean }>;
  readonly world: World;
  /** One or two words for the status bar. */
  readonly word: string;
  readonly depth: number;
  readonly pointers: ReadonlyArray<string>;
  /** A step worth a mark on the timeline. */
  readonly notable: boolean;
  readonly caption: { readonly what: string; readonly why: string; readonly next: string };
}

export interface StructRun {
  readonly frames: ReadonlyArray<StructFrame>;
  readonly bounds: Bounds;
  /** True when the run holds more than a single row of values. */
  readonly rich: boolean;
  readonly deepest: number;
  readonly recursive: boolean;
}

function partsOf(viz: Viz | null): Part[] {
  if (viz === null) return [];
  switch (viz.kind) {
    case 'data':
      return viz.panels.flatMap((p): Part[] => (p.type === 'picture' ? partsOf(p.viz) : [{ name: p.name, dim: false, kind: 'panel', panel: p }]));
    case 'list':
    case 'trie':
    case 'graph':
      return [{ name: `@${viz.kind}`, dim: false, kind: 'viz', viz }];
    case 'tree': {
      const label = new Map(viz.nodes.map((n) => [n.id, String(n.value)]));
      return [{ name: '@tree', dim: false, kind: 'viz', viz }, ...(viz.learner?.groups ?? []).map(([name, ids]): Part => ({ name, dim: false, kind: 'group', items: ids.map((id) => ({ id, label: label.get(id) ?? '?' })) }))];
    }
    default:
      return [];
  }
}

function extent(w: World): { top: number; bottom: number } {
  const byKey = new Map(w.objs.map((o) => [o.key, o]));
  let top = 0.5;
  let bottom = 0;
  for (const o of w.objs) {
    const half = o.shape === 'ball' ? o.h / 2 : 0;
    top = Math.max(top, o.y + (o.shape === 'ball' ? half : o.h) + (o.labelAt === 'top' ? 0.5 : 0.1));
    bottom = Math.min(bottom, o.y - half - 0.1);
  }
  for (const t of w.titles) [top, bottom] = [Math.max(top, t.y + 0.3), Math.min(bottom, t.y - (t.note === undefined ? 0.2 : 0.5))];
  for (const t of w.tags) {
    const o = byKey.get(t.at);
    if (o === undefined) continue;
    const half = o.shape === 'ball' ? o.h / 2 : 0;
    if (t.side === 'above') top = Math.max(top, o.y + (o.shape === 'ball' ? half : o.h) + 0.9 + t.row * 0.42);
    else bottom = Math.min(bottom, o.y - half - 0.85 - t.row * 0.42);
  }
  return { top, bottom };
}

export function deriveStructure(source: string, steps: ReadonlyArray<StructStep>): StructRun {
  const lines = source.split('\n');
  const depthOf = (i: number) => steps[i]?.stack?.depth ?? 1;
  const deepest = steps.reduce((a, _, i) => Math.max(a, depthOf(i)), 1);

  // ---- what is on stage after each line: the picture recorded before the next one
  const shown: Part[][] = [];
  const seenAt = new Map<string, { part: Part; depth: number }>();
  let anyPart = false;
  steps.forEach((s, k) => {
    const depth = depthOf(Math.min(k + 1, steps.length - 1));
    const found = partsOf((steps[k + 1] ?? s).viz);
    // A collection of nodes can be read two ways under one name. A map keeps its keys; a plain list is shown as its nodes.
    const twice = (p: Part) => found.some((q) => q !== p && q.name === p.name && (p.kind === 'group' ? q.kind === 'panel' && q.panel.type !== 'row' : p.kind === 'panel' && p.panel.type === 'row' && q.kind === 'group'));
    const parts = found.filter((p) => !twice(p));
    const names = new Set(parts.map((p) => p.name));
    for (const p of parts) seenAt.set(p.name, { part: p, depth });
    for (const [name, had] of seenAt) {
      if (names.has(name)) continue;
      // Still held by the caller while a deeper call runs: kept in view, faded. Otherwise it is gone.
      if (had.part.kind === 'group' && had.depth === depth && (steps[k + 1] ?? s).vars.some(([v]) => v === name)) parts.push({ ...had.part, items: [] });
      else if (had.depth < depth) parts.push({ ...had.part, dim: true });
      else seenAt.delete(name);
    }
    anyPart ||= parts.length > 0;
    shown.push(parts);
  });
  drawSubjects(source, steps, shown);
  tidy(shown);
  markChanges(shown);
  const all = shown.flat();
  const plain = all.every((p) => p.kind === 'panel' && p.panel.type === 'row' && p.panel.use === undefined && !p.panel.chars);
  const rich = !anyPart || !plain || new Set(all.map((p) => p.name)).size > 1;

  if (!anyPart && shown.every((parts) => parts.length === 0)) {
    // Nothing but plain values: they are the picture.
    const digits = readsDigits(source);
    const tables = digits ? null : dryRuns(source, steps);
    steps.forEach((s, k) => {
      const items = (steps[k + 1] ?? s).vars.filter(([, v]) => v.length <= 24).slice(0, digits ? 6 : 10);
      const table = tables?.[k];
      if (table !== undefined) shown[k] = [{ name: 'values', dim: false, kind: 'dryrun', table }];
      else if (items.length > 0) shown[k] = [{ name: 'values', dim: false, kind: 'values', items, ...(digits ? { digits } : {}) }];
    });
  }
  // The pile of calls is worth a place on stage only when a function calls itself.
  const recursive = steps.some((s) => s.stack !== undefined && new Set(s.stack.frames.map((f) => f.fn)).size < s.stack.frames.length);
  const trees = recursive ? callTrees(steps) : null;
  if (recursive)
    steps.forEach((s, k) => {
      const st = (steps[k + 1] ?? s).stack;
      const tree = trees?.[Math.min(k + 1, steps.length - 1)];
      if (tree != null) shown[k]!.push({ name: 'calls', dim: false, kind: 'calltree', tree });
      else if (st !== undefined && trees === null) shown[k]!.push({ name: 'calls', dim: false, kind: 'calls', stack: st });
    });

  const facts = gatherFacts(shown);

  // ---- draw every part on its own, then give each a fixed place big enough for all its steps
  let drop = 0;
  let before = new Map<string, string>();
  const drawn = shown.map((parts, k) => {
    const now = new Map<string, string>();
    const was = new Map(steps[k]!.vars);
    const changed = new Set((steps[k + 1] ?? steps[k]!).vars.filter(([n, v]) => was.get(n) !== v).map(([n]) => n));
    const out = parts.map((p) => {
      if (p.kind === 'viz') for (const [key, sign] of signsOf(p.viz)) now.set(key, sign);
      const f = facts.get(p.name)!;
      const d = drawPart(p, f, before, changed);
      const e = extent(d.world);
      // One floor line for everything: the room kept below it is the most any part needs.
      drop = Math.max(drop, -e.bottom);
      f.size = { w: Math.max(f.size.w, d.w), h: Math.max(f.size.h, e.top) };
      return { p, d };
    });
    before = now;
    return out;
  });
  const { at, bounds } = flow(new Map([...facts].map(([n, f]) => [n, { w: f.size.w, h: f.size.h + drop }])));

  const worlds = drawn.map((parts): World => {
    if (parts.length === 0) return EMPTY_WORLD;
    const objs: Obj[] = [];
    const links: Link[] = [];
    const tags: Tag[] = [];
    const titles: Title[] = [];
    for (const { p, d } of parts) {
      const o = at.get(p.name)!;
      const y = o.y + drop;
      const dim = p.dim ? { dim: true } : {};
      objs.push(...d.world.objs.map((x) => ({ ...x, ...dim, x: x.x + o.x, y: x.y + y })));
      links.push(...d.world.links.map((l) => ({ ...l, ...dim })));
      if (!p.dim) tags.push(...d.world.tags);
      titles.push(...d.world.titles.map((t) => ({ ...t, x: t.x + o.x, y: t.y + y })));
    }
    return { objs, links, tags, titles };
  });

  const frames = steps.map((s, index): StructFrame => {
    const after = steps[index + 1];
    const was = new Map(s.vars);
    const depth = depthOf(Math.min(index + 1, steps.length - 1));
    const step = after === undefined ? 0 : Math.sign(depth - depthOf(index));
    return {
      index,
      line: s.line,
      vars: (after ?? s).vars.map(([name, text]) => ({ name, text, changed: step === 0 && was.get(name) !== text })),
      world: worlds[index]!,
      depth,
      pointers: [...new Set(worlds[index]!.tags.filter((t) => !t.key.includes('#')).map((t) => t.text))],
      ...narrate({ text: lines[s.line - 1] ?? '', lines, step: s, after, deeper: step, was: shown[index - 1] ?? [], now: shown[index] ?? [], facts, recursive, branching: trees !== null }),
    };
  });
  return { frames, bounds, rich, deepest, recursive };
}

/** Lights what differs from the step before, for rows and maps that arrive without saying so. */
function markChanges(shown: Part[][]): void {
  const last = new Map<string, Part>();
  for (const parts of shown)
    parts.forEach((p, i) => {
      if (p.kind !== 'panel' || p.dim) return;
      const was = last.get(p.name);
      const d = p.panel;
      const o = was?.kind === 'panel' ? was.panel : undefined;
      if (d.type === 'row' && o?.type === 'row' && d.changed.length === 0) parts[i] = { ...p, panel: { ...d, changed: d.values.flatMap((v, k) => (k >= o.values.length || o.values[k] !== v ? [k] : [])) } };
      else if (d.type === 'map' && o?.type === 'map' && d.changed.length === 0) {
        const had = new Map(o.entries);
        parts[i] = { ...p, panel: { ...d, changed: d.entries.filter(([k, v]) => had.get(k) !== v).map(([k]) => k) } };
      }
      last.set(p.name, p);
    });
}

/**
 * Keeps the stage for what tells the story. Left to the variable list: a pair a loop is holding
 * for a moment (`[row, col]`), and a list or board that never changes beside a same-sized one that
 * does (the input, when the code works on a copy). A growing list of pairs becomes a lane of pairs.
 */
function tidy(shown: Part[][]): void {
  interface Seen {
    max: number;
    sizes: Set<number>;
    looks: Set<string>;
    size: string;
    type: string;
    cols: number;
    marked: boolean;
    special: boolean;
  }
  const seen = new Map<string, Seen>();
  for (const p of shown.flat()) {
    if (p.kind !== 'panel' || (p.panel.type !== 'row' && p.panel.type !== 'grid')) continue;
    const d = p.panel;
    const n = d.type === 'row' ? d.values.length + d.more : d.rows.length;
    const cols = d.type === 'grid' ? Math.max(0, ...d.rows.map((r) => r.length)) : 0;
    const s = seen.get(p.name) ?? { max: 0, sizes: new Set<number>(), looks: new Set<string>(), size: '', type: d.type, cols: 0, marked: false, special: false };
    s.max = Math.max(s.max, n);
    s.sizes.add(n);
    s.cols = Math.max(s.cols, cols);
    if (s.looks.size < 3) s.looks.add(JSON.stringify(d.type === 'row' ? d.values : d.rows));
    s.size = `${d.type}:${String(n)}x${String(cols)}`;
    s.marked ||= d.type === 'row' ? Object.keys(d.marks).length > 0 : d.at.length > 0;
    s.special ||= d.type === 'row' && d.use !== undefined;
    seen.set(p.name, s);
  }
  const others = new Set(shown.flat().map((p) => p.name));
  const drop = new Set<string>();
  for (const [name, s] of seen) {
    const still = s.looks.size === 1 && !s.marked && !s.special;
    const pair = s.type === 'row' && s.max <= 2 && s.sizes.size === 1 && !s.special && !s.marked;
    const copied = still && [...seen].some(([other, o]) => other !== name && o.size === s.size && o.looks.size > 1);
    if (others.size - drop.size > 1 && (pair || copied)) drop.add(name);
  }
  const lanes = new Set([...seen].filter(([, s]) => s.type === 'grid' && s.sizes.size > 1 && s.cols <= 3 && s.cols > 0).map(([n]) => n));
  for (const parts of shown) {
    const kept = parts.filter((p) => !drop.has(p.name)).map((p): Part => (p.kind === 'panel' && p.panel.type === 'grid' && lanes.has(p.name) ? { ...p, panel: { type: 'row', name: p.name, values: p.panel.rows.map((r) => `(${r.map(bare).join(', ')})`), marks: {}, changed: [], more: 0, chars: false } } : p));
    parts.splice(0, parts.length, ...kept);
  }
}

/**
 * Where list nodes stand: in the order they were linked once the lists were built, that is, just
 * before the first arrow that already pointed at a node was turned elsewhere. Nodes made after
 * that get rows of their own.
 */
function placeList(f: PartFacts, lists: ReadonlyArray<Extract<Viz, { kind: 'list' }>>): void {
  let loose: { row: number; x: number } | null = null;
  const put = (viz: Extract<Viz, { kind: 'list' }>) => {
    const next = new Map(viz.nodes.map((n) => [n.id, n.next]));
    const open = viz.nodes.filter((n) => !f.places.has(n.id));
    const targets = new Set(open.map((n) => n.next));
    for (const s of [...open.filter((n) => !targets.has(n.id)), ...open]) {
      if (f.places.has(s.id)) continue;
      const to = next.get(s.id);
      if (to == null || !next.has(to) || f.places.has(to)) {
        // Nodes with nothing after them share a row, up to six, with a gap between.
        if (loose === null || loose.x >= 6) loose = { row: f.rows++, x: 0 };
        f.places.set(s.id, { x: loose.x++, row: loose.row });
        continue;
      }
      const row = f.rows++;
      let x = 0;
      for (let at: number | null | undefined = s.id; at != null && next.has(at) && !f.places.has(at); at = next.get(at)) f.places.set(at, { x: x++, row });
    }
  };
  const was = new Map<number, number | null>();
  let built = lists.length - 1;
  for (const [i, viz] of lists.entries()) {
    if (viz.nodes.some((n) => was.get(n.id) != null && was.get(n.id) !== n.next)) {
      built = i - 1;
      break;
    }
    for (const n of viz.nodes) was.set(n.id, n.next);
  }
  const settled = lists[built];
  if (settled !== undefined) put(settled);
  // Later nodes: in the order they end up linked, else as they first appeared.
  const end = lists[lists.length - 1];
  if (end !== undefined) put(end);
  for (const viz of lists) if (viz.nodes.some((n) => !f.places.has(n.id))) put(viz);
}

/** What must be known about a part before any step of it is drawn. */
function gatherFacts(shown: ReadonlyArray<ReadonlyArray<Part>>): Map<string, PartFacts> {
  const facts = new Map<string, PartFacts>();
  const last = new Map<string, ReadonlyArray<string>>();
  const graphs = new Map<string, { n: number; edges: Map<string, readonly [number, number]> }>();
  for (const p of shown.flat()) {
    let f = facts.get(p.name);
    if (f === undefined) facts.set(p.name, (f = newFacts(p.name)));
    const widen = (labels: Iterable<string>, min?: number) => (f.width = Math.max(f.width, widthOf(labels, min)));
    if (p.kind === 'values' && p.digits === true) f.most = Math.max(f.most, ...p.items.map(([, v]) => (isWhole(v) ? v.length : 1)));
    else if (p.kind === 'dryrun') widen([...p.table.columns, ...p.table.rows.flat().map((v) => short(v, 14))], 0.9);
    else if (p.kind === 'values') widen(p.items.map(([, v]) => short(bare(v), 16)), 1.1);
    else if (p.kind === 'fill') widen(p.fill.values.map((v) => short(bare(v), 10)), 0.95);
    else if (p.kind === 'calls') f.width = Math.max(f.width, 3.2, ...p.stack.frames.slice(-CALLS_SHOWN).map((c) => Math.min(6, 0.6 + short(callText(c), 32).length * 0.17)));
    else if (p.kind === 'viz' && p.viz.kind === 'list') widen(p.viz.nodes.map((n) => short(bare(String(n.value)), 10)), 0.9);
    else if (p.kind === 'viz' && p.viz.kind === 'graph') {
      const g = graphs.get(p.name) ?? { n: 0, edges: new Map<string, readonly [number, number]>() };
      g.n = Math.max(g.n, p.viz.n);
      for (const e of p.viz.edges) g.edges.set(`${String(e.u)}-${String(e.v)}`, [e.u, e.v]);
      graphs.set(p.name, g);
    } else if (p.kind === 'panel') {
      const d = p.panel;
      if (d.type === 'grid') widen(d.rows.flat().map((v) => short(bare(v), 8)), 0.7);
      else if (d.type === 'map') widen(d.entries.flatMap(([k, v]) => [short(bare(k), 14), short(bare(v), 14)]), 0.8);
      else if (d.type === 'row') {
        f.use ??= d.use;
        f.most = Math.max(f.most, d.values.length);
        for (const v of d.values) {
          // A stand-in for infinity must not flatten every other pillar; it is drawn just past the tallest.
          if (isNumber(v) && Math.abs(Number(v)) >= 1e9) continue;
          if (isNumber(v)) [f.lo, f.hi] = [Math.min(f.lo, Number(v)), Math.max(f.hi, Number(v))];
          else f.numeric = false;
        }
        widen(d.values.map((v) => short(bare(v), 18)));
        const was = last.get(p.name);
        if (was !== undefined && was.length > 0 && d.values.length === was.length + 1 && was.every((v, i) => v === d.values[i + 1]) && !was.every((v, i) => v === d.values[i])) f.topFirst = true;
        last.set(p.name, d.values);
      }
    }
  }
  const lists = shown.flat().flatMap((p) => (p.kind === 'viz' && p.viz.kind === 'list' && !p.dim ? [p.viz] : []));
  const listFacts = facts.get('@list');
  if (listFacts !== undefined) placeList(listFacts, lists);
  for (const [name, g] of graphs) facts.get(name)!.graph = placeGraph(g.n, [...g.edges.values()]);
  return facts;
}
