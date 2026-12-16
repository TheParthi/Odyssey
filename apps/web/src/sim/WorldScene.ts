import { Stage3D, clamp, css, easeInOut, easeOutBack, lerp, mix, type Rgb, type Vec } from './Stage3D.js';
import { drawProp } from './props.js';
import { EMPTY_WORLD, type Bounds, type Link, type Obj, type Role, type World } from './world.js';

interface Pose {
  readonly o: Obj;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  alpha: number;
  color: Rgb;
}
interface Wire {
  readonly l: Link;
  alpha: number;
  color: Rgb;
  bend: number;
  /** 0..1: how much of the rod has been drawn out. */
  grown: number;
}

const D = 0.62;
/** How far a lifted thing comes toward the viewer. */
const LIFT = 0.55;

/** Draws a `World` and moves between two of them. Things with the same key travel; others enter or leave. */
export class WorldScene extends Stage3D {
  private world: World = EMPTY_WORLD;
  private bounds: Bounds = { x0: -1, x1: 1, y0: 0, y1: 1 };
  private boundsFrom: Bounds = this.bounds;
  private boundsTo: Bounds = this.bounds;
  private poses = new Map<string, Pose>();
  private from = new Map<string, Pose>();
  private to = new Map<string, Pose>();
  private wires = new Map<string, Wire>();
  private wiresFrom = new Map<string, Wire>();
  private tagsFrom = new Map<string, { x: number; y: number }>();
  private tagsAt = new Map<string, { x: number; y: number }>();
  /** True while the opening picture builds up. */
  private opening = true;

  constructor(canvas: HTMLCanvasElement, bounds: Bounds) {
    super(canvas, -0.2, 0.2);
    this.bounds = this.boundsFrom = this.boundsTo = bounds;
    this.resize();
  }

  refreshTheme(): void {
    this.palette = this.readPalette();
    this.setWorld(this.world, 0, this.boundsTo);
  }

  /** Shows `world`, with the camera framing `view`. */
  setWorld(world: World, ms: number, view: Bounds): void {
    this.world = world;
    this.opening = this.poses.size === 0;
    this.boundsFrom = this.opening ? view : this.bounds;
    this.boundsTo = view;
    this.from = new Map(this.poses);
    this.wiresFrom = new Map(this.wires);
    this.tagsFrom = new Map(this.tagsAt);
    this.to = new Map(world.objs.map((o) => [o.key, this.rest(o)]));
    this.play(ms);
  }

  private color(role: Role): Rgb {
    const P = this.palette;
    switch (role) {
      case 'active':
        return P.compare;
      case 'changed':
        return P.swap;
      case 'done':
        return P.fixed;
      case 'wait':
        return P.read;
      case 'muted':
        return mix(P.idle, P.bg, 0.55);
      case 'bad':
        return P.bad;
      case 'derived':
        return P.derived;
      case 'idle':
        return P.idle;
    }
  }

  private rest(o: Obj): Pose {
    return { o, x: o.x, y: o.y, z: (o.z ?? 0) + (o.lift === true ? LIFT : 0), w: o.w, h: o.h, alpha: o.dim === true ? 0.38 : 1, color: o.shape === 'slab' ? this.palette.floor : this.color(o.role) };
  }

  protected apply(t: number): void {
    const e = easeInOut(t);
    const [v, w] = [this.boundsFrom, this.boundsTo];
    this.bounds = { x0: lerp(v.x0, w.x0, e), x1: lerp(v.x1, w.x1, e), y0: lerp(v.y0, w.y0, e), y1: lerp(v.y1, w.y1, e) };
    const next = new Map<string, Pose>();
    let i = 0;
    const n = Math.max(1, this.to.size);
    for (const [key, b] of this.to) {
      const a = this.from.get(key);
      i++;
      if (a === undefined) {
        // The opening picture builds up one thing after another; later arrivals come at once.
        const own = this.opening ? clamp(t * 1.8 - (i / n) * 0.8, 0, 1) : t;
        const g = own >= 1 ? 1 : clamp(easeOutBack(own), 0, 1.15);
        const far = 1 - easeInOut(own);
        const how = this.opening ? 'grow' : (b.o.enter ?? 'grow');
        if (how === 'drop') next.set(key, { ...b, y: b.y + far * 2.2, alpha: b.alpha * clamp(own * 3, 0, 1) });
        else if (how === 'fromRight') next.set(key, { ...b, x: b.x + far * 2, alpha: b.alpha * clamp(own * 2.5, 0, 1) });
        else if (how === 'fromLeft') next.set(key, { ...b, x: b.x - far * 2, alpha: b.alpha * clamp(own * 2.5, 0, 1) });
        else next.set(key, { ...b, w: b.w * (b.o.shape === 'ball' ? g : 1), h: b.h * g, alpha: b.alpha * clamp(own * 2.5, 0, 1) });
        continue;
      }
      const travel = Math.hypot(b.x - a.x, b.y - a.y);
      // Things that travel past others come forward on the way, so they never pass through them.
      const arc = travel > 0.3 && b.o.shape !== 'slab' ? Math.sin(Math.PI * e) * Math.min(1, travel) * Math.sign(b.x - a.x || 1) * 0.6 : 0;
      const beat = b.o.role === 'changed' && a.o.label !== b.o.label ? Math.sin(Math.PI * t) * 0.18 : 0;
      next.set(key, {
        o: t < 0.4 && a.o.label !== b.o.label ? { ...b.o, label: a.o.label } : b.o,
        x: lerp(a.x, b.x, e),
        y: lerp(a.y, b.y, e) + beat,
        z: lerp(a.z, b.z, e) + arc,
        w: lerp(a.w, b.w, e),
        h: lerp(a.h, b.h, e),
        alpha: lerp(a.alpha, b.alpha, t),
        color: mix(a.color, b.color, e),
      });
    }
    for (const [key, a] of this.from) {
      if (this.to.has(key) || t >= 1) continue;
      const how = a.o.enter ?? 'grow';
      // What came in from above is lifted out again; the front of a queue walks off to the left.
      next.set(key, {
        ...a,
        y: how === 'drop' ? a.y + e * 2.2 : a.y,
        x: how === 'fromRight' || how === 'fromLeft' ? a.x - e * 1.6 : a.x,
        h: how === 'grow' ? a.h * (1 - e * 0.6) : a.h,
        alpha: a.alpha * (1 - t),
      });
    }
    this.poses = next;

    const wires = new Map<string, Wire>();
    for (const l of this.world.links) {
      const a = this.wiresFrom.get(l.key);
      const color = this.color(l.role);
      const alpha = l.dim === true ? 0.35 : 1;
      const bend = l.bend ?? 0;
      if (a === undefined) wires.set(l.key, { l, alpha, color, bend, grown: this.opening ? clamp(t * 2 - 1, 0, 1) : e });
      // Pointed somewhere new: the old arrow is drawn back, then the new one reaches out.
      else if (a.l.to !== l.to || a.l.from !== l.from) wires.set(l.key, t < 0.4 ? { ...a, color: mix(a.color, color, t / 0.4), grown: 1 - t / 0.4 } : { l, alpha, color, bend, grown: easeInOut((t - 0.4) / 0.6) });
      else wires.set(l.key, { l, alpha: lerp(a.alpha, alpha, t), color: mix(a.color, color, e), bend: lerp(a.bend, bend, e), grown: lerp(a.grown, 1, e) });
    }
    for (const [key, a] of this.wiresFrom) if (!wires.has(key) && t < 1) wires.set(key, { ...a, alpha: a.alpha * (1 - t) });
    this.wires = wires;

    const tags = new Map<string, { x: number; y: number }>();
    for (const g of this.world.tags) {
      const p = this.to.get(g.at);
      if (p === undefined) continue;
      const half = p.o.shape === 'ball' ? p.h / 2 : 0;
      const y = g.side === 'below' ? p.y - half : p.y + (p.o.shape === 'ball' ? half : p.h);
      const a = this.tagsFrom.get(g.key) ?? { x: p.x, y };
      tags.set(g.key, { x: lerp(a.x, p.x, e), y: lerp(a.y, y, e) });
    }
    this.tagsAt = tags;
  }

  // ------------------------------------------------------------------ drawing

  private text(s: string, x: number, y: number, size: number, color: Rgb, alpha: number, opts: { mono?: boolean; weight?: number; max?: number } = {}): void {
    if (s === '' || size < 4) return;
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    const face = opts.mono === true ? this.mono : this.font;
    const weight = String(opts.weight ?? 600);
    c.font = `${weight} ${String(size)}px ${face}`;
    const wide = c.measureText(s).width;
    if (opts.max !== undefined && wide > opts.max) c.font = `${weight} ${String(Math.max(5, (size * opts.max) / wide))}px ${face}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = css(color);
    c.fillText(s, x, y);
    c.restore();
  }

  private ink(on: Rgb): Rgb {
    return on[0] * 0.3 + on[1] * 0.59 + on[2] * 0.11 > 135 ? [17, 17, 27] : [255, 255, 255];
  }

  private ball(p: Pose): void {
    const c = this.ctx;
    const s = this.project([p.x, p.y, p.z]);
    const edge = this.project([p.x, p.y + p.h / 2, p.z]);
    const r = Math.max(0.5, Math.abs(s.y - edge.y));
    c.save();
    c.globalAlpha = p.alpha;
    c.shadowColor = `rgba(0,0,0,${this.palette.dark ? '0.55' : '0.25'})`;
    c.shadowBlur = r * 0.5;
    c.shadowOffsetY = r * 0.28;
    const g = c.createRadialGradient(s.x - r * 0.38, s.y - r * 0.42, r * 0.08, s.x, s.y, r * 1.05);
    g.addColorStop(0, css(mix(p.color, [255, 255, 255], 0.55)));
    g.addColorStop(0.42, css(p.color));
    g.addColorStop(1, css(mix(p.color, [0, 0, 0], 0.48)));
    c.beginPath();
    c.arc(s.x, s.y, r, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.restore();
    this.text(p.o.label, s.x, s.y, r * 0.86, this.ink(p.color), p.alpha, { max: r * 1.6 });
    if (p.o.sub !== undefined) this.text(p.o.sub, s.x, s.y + r + this.unit * 0.17, clamp(this.unit * 0.21, 9, 17), this.palette.muted, p.alpha, { mono: true });
  }

  private block(p: Pose): void {
    const c = this.ctx;
    const d = p.o.d ?? D;
    if (p.o.shape === 'frame') {
      // A container: its floor and two posts. What is inside stays in view.
      this.box(p.x, p.y - 0.12, p.y, p.z, p.w + 0.24, d + 0.3, this.palette.floor, p.alpha);
      this.box(p.x - p.w / 2 - 0.06, p.y, p.y + p.h, p.z, 0.1, d + 0.1, this.palette.floor, p.alpha * 0.9);
      this.box(p.x + p.w / 2 + 0.06, p.y, p.y + p.h, p.z, 0.1, d + 0.1, this.palette.floor, p.alpha * 0.9);
      return;
    }
    if (p.o.shape !== 'slab' && p.alpha > 0.3) {
      // A soft contact shadow just under the block.
      const a = this.project([p.x - p.w / 2, p.y, p.z + d / 2]);
      const b = this.project([p.x + p.w / 2, p.y, p.z + d / 2]);
      c.save();
      c.globalAlpha = p.alpha * (this.palette.dark ? 0.45 : 0.18);
      c.filter = `blur(${String(Math.max(2, this.unit * 0.09))}px)`;
      c.fillStyle = 'black';
      c.fillRect(a.x, (a.y + b.y) / 2 - this.unit * 0.04, b.x - a.x + this.unit * 0.14, this.unit * 0.16);
      c.restore();
    }
    if (p.o.prop !== undefined) {
      drawProp(
        { ctx: c, palette: this.palette, eye: this.eye, project: (v) => this.project(v), poly: (v, fill, stroke) => this.poly(v, fill, stroke), box: (...a) => this.box(...a) },
        p.o.prop,
        { x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, d, alpha: p.alpha, tint: p.o.role === 'idle' ? null : p.color },
      );
      return;
    }
    this.box(p.x, p.y, p.y + Math.max(0.02, p.h), p.z, p.w, d, p.color, p.alpha);
    if (p.o.shape === 'slab') {
      if (p.o.label !== '') {
        const s = this.project([p.x, p.y + p.h / 2, p.z + d / 2]);
        this.text(p.o.label, s.x, s.y, this.unit * p.h * 0.6, this.palette.text, p.alpha, { max: this.unit * p.w * 0.92 });
      }
      return;
    }
    const size = clamp(this.unit * 0.36, 9, 26);
    if (p.o.labelAt === 'top') {
      const s = this.project([p.x, p.y + p.h + 0.24, p.z]);
      this.text(p.o.label, s.x, s.y, size, this.palette.text, p.alpha, { max: this.unit * (p.w + 0.22) });
    } else {
      const s = this.project([p.x, p.y + p.h / 2, p.z + d / 2]);
      this.text(p.o.label, s.x, s.y, Math.min(size, this.unit * p.h * 0.62), this.ink(p.color), p.alpha, { max: this.unit * p.w * 0.86 });
    }
    if (p.o.sub !== undefined) {
      const s = this.project([p.x, p.y - 0.22, p.z + d / 2]);
      this.text(p.o.sub, s.x, s.y, clamp(this.unit * 0.21, 8, 16), this.palette.muted, p.alpha, { mono: true, weight: 500, max: this.unit * (p.w + 0.25) });
    }
  }

  private wire(w: Wire): void {
    const a = this.poses.get(w.l.from);
    const b = this.poses.get(w.l.to);
    if (a === undefined || b === undefined || w.grown <= 0.01) return;
    const c = this.ctx;
    const mid = (p: Pose): Vec => [p.x, p.o.shape === 'ball' ? p.y : p.y + p.h / 2, p.z];
    const A = this.project(mid(a));
    const B = this.project(mid(b));
    const len = Math.hypot(B.x - A.x, B.y - A.y);
    if (len < 1) return;
    const C = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - w.bend * this.unit * 2 };
    const at = (t: number) => ({ x: (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * C.x + t * t * B.x, y: (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * C.y + t * t * B.y });
    const inside = (p: Pose, q: { x: number; y: number }, m: { x: number; y: number }) =>
      p.o.shape === 'ball' ? Math.hypot(q.x - m.x, q.y - m.y) < (p.h / 2) * this.unit * 1.04 : Math.abs(q.x - m.x) < (p.w / 2) * this.unit * 1.05 && Math.abs(q.y - m.y) < (p.h / 2) * this.unit * 1.15;
    // Trim both ends to the surface of the things they join.
    let t0 = 0;
    let t1 = 1;
    while (t0 < 0.48 && inside(a, at(t0), A)) t0 += 0.01;
    while (t1 > 0.52 && inside(b, at(t1), B)) t1 -= 0.01;
    const end = lerp(t0, t1, w.grown);
    c.save();
    c.globalAlpha = w.alpha;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const trace = () => {
      c.beginPath();
      for (let k = 0; k <= 24; k++) {
        const q = at(lerp(t0, end, k / 24));
        if (k === 0) c.moveTo(q.x, q.y);
        else c.lineTo(q.x, q.y);
      }
    };
    const thick = clamp(this.unit * 0.1, 2, 8);
    trace();
    c.strokeStyle = css(mix(w.color, [0, 0, 0], this.palette.dark ? 0.5 : 0.25));
    c.lineWidth = thick;
    c.stroke();
    c.translate(0, -thick * 0.16);
    trace();
    c.strokeStyle = css(mix(w.color, [255, 255, 255], 0.22));
    c.lineWidth = thick * 0.45;
    c.stroke();
    c.translate(0, thick * 0.16);
    if (w.l.directed) {
      const tip = at(end);
      const back = at(Math.max(t0, end - 0.05));
      const ang = Math.atan2(tip.y - back.y, tip.x - back.x);
      const s = clamp(this.unit * 0.2, 6, 14);
      c.beginPath();
      c.moveTo(tip.x + Math.cos(ang) * s * 0.3, tip.y + Math.sin(ang) * s * 0.3);
      c.lineTo(tip.x - Math.cos(ang - 0.5) * s, tip.y - Math.sin(ang - 0.5) * s);
      c.lineTo(tip.x - Math.cos(ang + 0.5) * s, tip.y - Math.sin(ang + 0.5) * s);
      c.closePath();
      c.fillStyle = css(mix(w.color, [255, 255, 255], 0.2));
      c.fill();
    }
    c.restore();
    if (w.l.label !== undefined) {
      const m = at(0.5);
      this.chip(w.l.label, m.x, m.y, this.palette.floor, this.palette.text, w.l.big === true ? clamp(this.unit * 0.32, 10, 17) : clamp(this.unit * 0.2, 8, 14), w.alpha * w.grown);
    }
  }

  protected draw(): void {
    const c = this.ctx;
    const P = this.palette;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (this.w < 10 || this.h < 10) return;
    const b = this.bounds;
    const span = Math.max(b.x1 - b.x0, b.y1 - b.y0, 6);
    this.fit(
      [[b.x0, b.y0, 0.6], [b.x1, b.y0, 0.6], [b.x0, b.y1, 0], [b.x1, b.y1, 0], [b.x0, b.y0, -0.3], [b.x1, b.y1, -0.3]],
      [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0],
      span * 3.4,
    );
    // How large one block is drawn, for the checks that look for crowded scenes.
    this.canvas.dataset['unit'] = this.unit.toFixed(1);

    for (const t of this.world.titles) {
      const s = this.project([t.x, t.y, 0]);
      const size = clamp(this.unit * 0.27, 10, 17);
      const up = t.under === true ? -size * 0.4 : t.note !== undefined ? size * 1.25 : 0;
      this.text(t.text, s.x, s.y - up, size, P.text, 1, { mono: true, ...(t.max === undefined ? {} : { max: t.max * this.unit }) });
      if (t.note !== undefined) this.text(t.note, s.x, s.y - up + size * 1.25, size * 0.82, P.muted, 1, { weight: 400 });
    }
    // Slabs and containers, then rods, then everything that stands on or joins them, far to near.
    const all = [...this.poses.values()];
    for (const p of all) if (p.o.shape === 'slab' || p.o.shape === 'frame') this.block(p);
    for (const w of this.wires.values()) if (w.l.over !== true) this.wire(w);
    const solid = all.filter((p) => p.o.shape === 'block' || p.o.shape === 'ball').map((p) => ({ p, depth: this.project([p.x, p.y, p.z]).depth }));
    // Depth does not depend on height here: at the same depth the lower thing is drawn first.
    solid.sort((m, n) => (Math.abs(n.depth - m.depth) > 1e-6 ? n.depth - m.depth : m.p.y - n.p.y));
    for (const { p } of solid) {
      if (p.o.shape === 'ball') this.ball(p);
      else this.block(p);
    }
    for (const w of this.wires.values()) if (w.l.over === true) this.wire(w);

    const size = clamp(this.unit * 0.25, 9, 16);
    for (const g of this.world.tags) {
      const at = this.tagsAt.get(g.key);
      const p = this.to.get(g.at);
      if (at === undefined || p === undefined) continue;
      const s = this.project([at.x, at.y, p.z + (p.o.shape === 'ball' ? 0 : D / 2)]);
      const dir = g.side === 'below' ? 1 : -1;
      const gap = this.unit * (p.o.sub !== undefined && g.side === 'below' ? 0.46 : p.o.labelAt === 'top' && g.side === 'above' ? 0.5 : 0.16);
      const y = s.y + dir * (gap + size * (1.15 + g.row * 1.65));
      if (g.row === 0) {
        c.strokeStyle = css(P.text, 0.6);
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(s.x, s.y + dir * (gap - 2));
        c.lineTo(s.x, y - dir * size * 0.7);
        c.stroke();
      }
      this.chip(g.text, s.x, y, P.text, P.bg, size);
    }
  }
}
