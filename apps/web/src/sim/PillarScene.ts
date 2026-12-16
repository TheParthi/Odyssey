import { LIGHT, Stage3D, clamp, css, easeInOut, easeOutBack, lerp, mix, type Rgb, type Vec } from './Stage3D.js';
import type { SimFrame } from './model.js';

/**
 * The 3D array scene: real geometry, drawn by this file.
 *
 * Every element is a box in world space. A perspective camera orbits the scene, faces are lit
 * from one light, boxes are drawn far to near, and each throws a soft shadow on the platform.
 * It is a 2D canvas, not WebGL: for a row of boxes on a plane a WebGL engine (three.js is about
 * 170 kB compressed) would buy soft shadow maps and little else, at the cost of a new dependency
 * in an app that ships none for rendering. Numbers and labels stay crisp at any zoom.
 *
 * The scene holds no algorithm knowledge. It is handed a frame and moves from the picture it is
 * showing to the picture that frame describes; an element keeps its identity (`id`) as it moves.
 */

type Role = 'idle' | 'compare' | 'swap' | 'write' | 'read' | 'fixed';

interface Pose {
  x: number;
  lift: number;
  z: number;
  height: number;
  alpha: number;
  color: Rgb;
  value: number;
  role: Role;
  ghost: boolean;
}

const WIDTH = 0.64;
const DEPTH = 0.64;
const MAX_H = 3.1;
const MIN_H = 0.3;
/** Where a value waits while a temporary variable holds it: its own slot, left of index 0. */
const TEMP_X = -1.4;
const FRONT = 1.5;

export class PillarScene extends Stage3D {
  private poses = new Map<number, Pose>();
  private from = new Map<number, Pose>();
  private to = new Map<number, Pose>();
  private pointers = new Map<string, { x: number; row: number }>();
  private pointersFrom = new Map<string, { x: number; row: number }>();
  private pointersTo = new Map<string, { x: number; row: number }>();
  private frame: SimFrame | null = null;
  private count = 0;
  private lo = 0;
  private span = 1;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    this.resize();
  }

  /** The value range of the whole run, so a pillar's height means the same thing at every step. */
  setRange(min: number, max: number, tempName: string | null): void {
    this.lo = Math.min(0, min);
    this.span = Math.max(1, max - this.lo);
    this.tempName = tempName;
  }
  /** The temporary variable this run swaps through, if it uses one: it gets a slot of its own. */
  private tempName: string | null = null;

  /** Call after the theme changes. */
  refreshTheme(): void {
    this.palette = this.readPalette();
    if (this.frame !== null) this.setFrame(this.frame, 0);
  }

  /** Moves the scene to `frame` over `ms` milliseconds (0, or reduced motion, snaps). */
  setFrame(frame: SimFrame, ms: number): void {
    this.frame = frame;
    this.count = Math.max(this.count, frame.items.length);
    if (frame.items.length > 0) this.count = frame.items.length;
    const target = new Map<number, Pose>();
    const roleAt = (i: number): Role => (frame.active?.indices.includes(i) === true ? frame.active.role : frame.fixed[i] === true ? 'fixed' : 'idle');
    frame.items.forEach((item, i) => {
      const role = item.ghost ? 'idle' : roleAt(i);
      const heldHere = frame.held !== null && frame.held.inArray && frame.held.id === item.id;
      target.set(item.id, {
        x: i,
        lift: heldHere ? 0.5 : role === 'compare' || role === 'swap' ? 0.3 : role === 'write' || role === 'read' ? 0.18 : 0,
        z: 0,
        height: this.heightOf(item.value),
        alpha: item.ghost ? 0.28 : role === 'idle' && frame.range !== undefined && (i < frame.range.from || i > frame.range.to) ? 0.32 : 1,
        color: this.palette[role],
        value: item.value,
        role,
        ghost: item.ghost,
      });
    });
    if (frame.held !== null && !frame.held.inArray) {
      target.set(frame.held.id, { x: TEMP_X, lift: 0, z: 0, height: this.heightOf(frame.held.value), alpha: 1, color: this.palette.swap, value: frame.held.value, role: 'swap', ghost: false });
    }
    const rows = new Map<number, number>();
    const pointerTarget = new Map<string, { x: number; row: number }>();
    for (const p of frame.pointers) {
      const row = rows.get(p.index) ?? 0;
      rows.set(p.index, row + 1);
      pointerTarget.set(p.label, { x: p.index, row });
    }

    this.from = new Map(this.poses);
    this.pointersFrom = new Map(this.pointers);
    this.to = target;
    this.pointersTo = pointerTarget;
    this.play(ms);
  }

  private heightOf(value: number): number {
    return MIN_H + ((value - this.lo) / this.span) * (MAX_H - MIN_H);
  }

  /** Writes the in-between picture for progress `t` of the current move. */
  protected apply(t: number): void {
    // A line that both compares and swaps shows the comparison first, then the move.
    const both = this.frame?.verdict != null && this.frame.active?.role === 'swap';
    const liftT = both ? clamp(t / 0.3, 0, 1) : t;
    const moveT = both ? clamp((t - 0.3) / 0.7, 0, 1) : t;
    const e = easeInOut(moveT);
    const next = new Map<number, Pose>();
    for (const [id, b] of this.to) {
      const a = this.from.get(id);
      if (a === undefined) {
        // New on stage: it grows out of the platform.
        const g = clamp(easeOutBack(clamp(t * 1.2 - b.x * 0.04, 0, 1)), 0, 1.2);
        next.set(id, { ...b, height: b.height * g, alpha: b.alpha * clamp(t * 2, 0, 1) });
        continue;
      }
      const travel = b.x - a.x;
      const moving = Math.abs(travel) > 0.01;
      // Elements that trade places pass each other in depth: the one going right comes forward.
      const arc = moving ? Math.sin(Math.PI * e) : 0;
      const settle = b.role === 'fixed' && a.role !== 'fixed' ? Math.sin(Math.PI * clamp(t, 0, 1)) * 0.12 : 0;
      next.set(id, {
        ...b,
        x: lerp(a.x, b.x, e),
        lift: lerp(a.lift, b.lift, easeInOut(liftT)) + arc * 0.12 + settle,
        z: lerp(a.z, b.z, e) + arc * Math.sign(travel) * 0.85,
        height: lerp(a.height, b.height, easeInOut(t)),
        alpha: lerp(a.alpha, b.alpha, t),
        color: mix(a.color, b.color, easeInOut(liftT)),
      });
    }
    for (const [id, a] of this.from) {
      if (this.to.has(id) || t >= 1) continue;
      next.set(id, { ...a, alpha: a.alpha * (1 - t), height: a.height * (1 - t * 0.6) });
    }
    this.poses = next;
    const ptr = new Map<string, { x: number; row: number }>();
    for (const [label, b] of this.pointersTo) {
      const a = this.pointersFrom.get(label) ?? b;
      ptr.set(label, { x: lerp(a.x, b.x, easeInOut(t)), row: lerp(a.row, b.row, t) });
    }
    this.pointers = ptr;
  }

  // ------------------------------------------------------------------ camera

  private setCamera(): void {
    const n = Math.max(1, this.count);
    const target: Vec = [(n - 1) / 2, MAX_H * 0.42, 0];
    const dist = Math.max(16, n * 3.2);
    // Fit what must be visible: the platform, the tallest pillar with its label, the pointer rows.
    const x0 = this.tempName === null ? -0.75 : TEMP_X - 0.7;
    const x1 = n - 0.25;
    // Room above the tallest pillar for it to lift (0.5) and for the question asked about it (0.95 above, plus the label itself).
    const top = MAX_H + 2;
    const must: Vec[] = [
      [x0, 0, -0.7], [x1, 0, -0.7], [x0, -0.85, FRONT], [x1, -0.85, FRONT],
      [x0, top, -0.4], [x1, top, -0.4], [x0, top, 0.4], [x1, top, 0.4],
    ];
    this.fit(must, target, dist);
  }

  // ------------------------------------------------------------------ drawing

  private shadow(p: Pose): void {
    const c = this.ctx;
    const reach = (p.height + p.lift) * 0.5;
    const x0 = p.x - WIDTH / 2;
    const x1 = p.x + WIDTH / 2;
    const z0 = p.z - DEPTH / 2;
    const z1 = p.z + DEPTH / 2;
    const dx = (-LIGHT[0] / LIGHT[1]) * reach;
    const dz = (-LIGHT[2] / LIGHT[1]) * reach;
    const y = 0.002;
    c.save();
    c.globalAlpha = p.alpha;
    c.filter = `blur(${String(Math.max(2, this.unit * (0.08 + p.lift * 0.12)))}px)`;
    this.poly([[x0, y, z1], [x1, y, z1], [x1 + dx, y, z1 + dz], [x1 + dx, y, z0 + dz], [x0 + dx, y, z0 + dz], [x0, y, z0]], `rgba(0,0,0,${String(this.palette.dark ? 0.5 - p.lift * 0.12 : 0.2 - p.lift * 0.05)})`);
    c.restore();
  }

  protected draw(): void {
    const c = this.ctx;
    const P = this.palette;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (this.w < 10 || this.h < 10) return;
    this.setCamera();
    const n = Math.max(1, this.count);
    const size = clamp(this.unit * 0.3, 11, 24);

    // The platform: a slab with a lit top and a darker front, and a slot marked for each index.
    const x0 = this.tempName === null ? -0.75 : TEMP_X - 0.7;
    const x1 = n - 0.25;
    this.box((x0 + x1) / 2, -0.2, 0, (FRONT - 0.7) / 2, x1 - x0, FRONT + 0.7, P.floor, 1);
    // The lit front edge of the platform.
    {
      const a = this.project([x0, 0, FRONT]);
      const b = this.project([x1, 0, FRONT]);
      c.strokeStyle = css(P.floorEdge, 0.9);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    // The temporary variable's own slot.
    if (this.tempName !== null) {
      this.poly([[TEMP_X - 0.42, 0.002, 0.42], [TEMP_X + 0.42, 0.002, 0.42], [TEMP_X + 0.42, 0.002, -0.42], [TEMP_X - 0.42, 0.002, -0.42]], css(P.swap, 0.14), css(P.swap, 0.85));
      const t = this.project([TEMP_X, 0.001, 0.86]);
      c.font = `600 ${String(size * 0.78)}px ${this.mono}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = css(P.swap);
      c.fillText(this.tempName, t.x, t.y);
    }
    for (let i = 0; i < n; i++) {
      this.poly([[i - 0.4, 0.001, 0.4], [i + 0.4, 0.001, 0.4], [i + 0.4, 0.001, -0.4], [i - 0.4, 0.001, -0.4]], css(mix(P.floor, P.floorEdge, 0.35), 0.55));
    }

    const all = [...this.poses.values()];
    for (const p of all) if (!p.ghost) this.shadow(p);

    // Index numbers, on the platform in front of each slot.
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `500 ${String(size * 0.78)}px ${this.mono}`;
    c.fillStyle = css(P.muted);
    for (let i = 0; i < n; i++) {
      const s = this.project([i, 0.001, 0.86]);
      c.fillText(String(i), s.x, s.y);
    }

    // Pillars, far to near.
    const ordered = all
      .map((p) => ({ p, depth: this.project([p.x, (p.height + p.lift) / 2, p.z]).depth }))
      .sort((a, b) => b.depth - a.depth);
    for (const { p } of ordered) {
      this.box(p.x, p.lift, p.lift + Math.max(0.02, p.height), p.z, WIDTH, DEPTH, p.color, p.alpha, p.ghost);
      const s = this.project([p.x, p.lift + p.height + 0.32, p.z]);
      if (p.role === 'idle' || p.ghost) {
        c.save();
        c.globalAlpha = p.alpha;
        c.font = `600 ${String(size)}px ${this.font}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = css(P.text);
        c.fillText(String(p.value), s.x, s.y);
        c.restore();
      } else {
        this.chip(String(p.value), s.x, s.y, p.color, P.onRole, size, p.alpha);
      }
    }

    // Pointer tags under the platform's front edge, each with a stem to its slot.
    for (const [label, ptr] of this.pointers) {
      const anchor = this.project([ptr.x, -0.2, FRONT]);
      const y = anchor.y + size * (1.5 + ptr.row * 1.8);
      c.strokeStyle = css(P.text, 0.55);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(anchor.x, anchor.y + 2);
      c.lineTo(anchor.x, y - size * 0.8);
      c.stroke();
      c.beginPath();
      c.moveTo(anchor.x - 4, anchor.y + 8);
      c.lineTo(anchor.x, anchor.y + 2);
      c.lineTo(anchor.x + 4, anchor.y + 8);
      c.stroke();
      this.chip(label, anchor.x, y, P.text, P.bg, size * 0.86);
    }

    // The question the code just asked, above the pair, with its answer in words.
    const f = this.frame;
    if (f?.verdict != null && this.progress > 0.12) {
      const v = f.verdict;
      const at = [v.left, v.right, v.pair?.bi ?? -1].filter((i) => i >= 0);
      const a = [...this.poses.values()].filter((p) => !p.ghost && at.some((i) => Math.abs(p.x - i) < 0.5));
      const topY = Math.max(MAX_H * 0.5, ...a.map((p) => p.lift + p.height)) + 0.95;
      const s = this.project([at.reduce((x, y) => x + y, 0) / Math.max(1, at.length), topY, 0]);
      const name = (value: number, index: number) => (index >= 0 || v.other === undefined ? String(value) : `${v.other} ${String(value)}`);
      const leftText = v.pair === undefined ? name(v.leftValue, v.left) : `${String(v.pair.a)} ${v.pair.sign} ${String(v.pair.b)}`;
      const text = `${leftText} ${v.op} ${name(v.rightValue, v.right)}   ${v.result ? 'Yes' : 'No'}`;
      const pop = clamp((this.progress - 0.12) / 0.25, 0, 1);
      this.chip(text, s.x, s.y + (1 - easeOutBack(pop)) * 10, v.result ? P.compare : mix(P.floor, P.text, 0.25), v.result ? P.onRole : P.text, size * 1.05, pop);
    }
    // While the temporary only holds a copy, say so beside the element it copied.
    if (f?.held != null && f.held.inArray) {
      const pose = this.poses.get(f.held.id);
      if (pose !== undefined) {
        const s = this.project([pose.x, pose.lift + pose.height + 0.32, pose.z]);
        this.chip(`${f.held.name} = ${String(f.held.value)}`, s.x, s.y - size * 1.9, P.swap, P.onRole, size * 0.86);
      }
    }
  }
}
