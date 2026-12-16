/**
 * The shared 3D stage: camera, light, theme colours and the drawing of solid shapes on a 2D
 * canvas. Scenes extend it and decide what to draw; nothing here knows about algorithms.
 */

export type Vec = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

export interface Palette {
  bg: Rgb;
  floor: Rgb;
  floorEdge: Rgb;
  text: Rgb;
  muted: Rgb;
  idle: Rgb;
  compare: Rgb;
  swap: Rgb;
  write: Rgb;
  read: Rgb;
  fixed: Rgb;
  bad: Rgb;
  /** A value the run worked out. */
  derived: Rgb;
  onRole: Rgb;
  dark: boolean;
}

export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (c: Rgb, alpha = 1) => `rgba(${String(Math.round(c[0]))},${String(Math.round(c[1]))},${String(Math.round(c[2]))},${String(alpha)})`;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

export const LIGHT: Vec = norm([-0.62, 0.7, 0.42]);

export abstract class Stage3D {
  protected readonly ctx: CanvasRenderingContext2D;
  protected palette: Palette;
  protected yaw: number;
  protected pitch: number;
  protected start = 0;
  protected duration = 0;
  protected progress = 1;
  protected raf = 0;
  protected w = 0;
  protected h = 0;
  protected dpr = 1;
  protected project!: (p: Vec) => { x: number; y: number; depth: number };
  /** Pixels per world unit at the middle of the scene. */
  protected unit = 40;
  protected eye: Vec = [0, 0, 0];
  protected font = 'system-ui, sans-serif';
  protected mono = 'ui-monospace, monospace';
  private readonly observer: ResizeObserver | null;
  private readonly reduced: boolean;
  private drag: { x: number; y: number; yaw: number; pitch: number } | null = null;

  constructor(
    protected readonly canvas: HTMLCanvasElement,
    private readonly yaw0 = -0.3,
    private readonly pitch0 = 0.3,
  ) {
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('This browser cannot draw the scene.');
    this.ctx = ctx;
    this.yaw = yaw0;
    this.pitch = pitch0;
    this.palette = this.readPalette();
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.resize());
    this.observer?.observe(canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('dblclick', this.resetCamera);
  }

  /** Draws the whole scene at the current progress. Called between `begin` and nothing else. */
  protected abstract draw(): void;
  /** Writes the in-between state for progress `t`. */
  protected abstract apply(t: number): void;
  /** Re-reads colours and shows the current frame at once. */
  abstract refreshTheme(): void;

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('dblclick', this.resetCamera);
  }

  readonly resetCamera = (): void => {
    this.yaw = this.yaw0;
    this.pitch = this.pitch0;
    this.draw();
  };

  /** Plays `apply` from 0 to 1 over `ms` (0, or reduced motion, snaps to the end). */
  protected play(ms: number): void {
    cancelAnimationFrame(this.raf);
    if (ms <= 0 || this.reduced) {
      this.progress = 1;
      this.apply(1);
      this.draw();
      return;
    }
    this.duration = ms;
    this.start = performance.now();
    this.progress = 0;
    const tick = (now: number) => {
      this.progress = clamp((now - this.start) / this.duration, 0, 1);
      this.apply(this.progress);
      this.draw();
      if (this.progress < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Points the camera at `target` from `dist` away and scales so every point of `must` is on screen. */
  protected fit(must: ReadonlyArray<Vec>, target: Vec, dist: number): void {
    const eye: Vec = [target[0] + dist * Math.sin(this.yaw) * Math.cos(this.pitch), target[1] + dist * Math.sin(this.pitch), target[2] + dist * Math.cos(this.yaw) * Math.cos(this.pitch)];
    // The camera sits above the scene but looks level, like an architectural drawing: the tops
    // are visible and every vertical edge stays vertical on screen.
    const f = norm([target[0] - eye[0], 0, target[2] - eye[2]]);
    const r = norm(cross(f, [0, 1, 0]));
    const u: Vec = [0, 1, 0];
    const raw = (p: Vec) => {
      const v = sub(p, eye);
      const depth = Math.max(0.1, dot(v, f));
      return { x: dot(v, r) / depth, y: dot(v, u) / depth, depth };
    };
    const pts = must.map(raw);
    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y));
    const pad = Math.min(this.w, this.h) * 0.05;
    const s = Math.min((this.w - pad * 2) / (maxX - minX), (this.h - pad * 2) / (maxY - minY));
    const cx = this.w / 2 - ((minX + maxX) / 2) * s;
    const cy = this.h / 2 + ((minY + maxY) / 2) * s;
    this.unit = s / dist;
    this.eye = eye;
    this.project = (p) => {
      const q = raw(p);
      return { x: cx + q.x * s, y: cy - q.y * s, depth: q.depth };
    };
  }

  protected poly(points: ReadonlyArray<Vec>, fill: string, stroke?: string): void {
    const c = this.ctx;
    c.beginPath();
    points.forEach((p, i) => {
      const s = this.project(p);
      if (i === 0) c.moveTo(s.x, s.y);
      else c.lineTo(s.x, s.y);
    });
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke !== undefined) {
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke();
    }
  }

  /** A lit box: only the faces turned to the camera, each shaded by the light, darker toward its foot. */
  protected box(cx: number, y0: number, y1: number, cz: number, w: number, d: number, color: Rgb, alpha: number, dashed = false): void {
    const c = this.ctx;
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    const faces: Array<{ n: Vec; pts: Vec[]; side: boolean }> = [
      { n: [0, 0, 1], pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], side: true },
      { n: [0, 0, -1], pts: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], side: true },
      { n: [1, 0, 0], pts: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], side: true },
      { n: [-1, 0, 0], pts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side: true },
      { n: [0, 1, 0], pts: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], side: false },
    ];
    c.save();
    c.globalAlpha = alpha;
    if (dashed) c.setLineDash([4, 4]);
    for (const f of faces) {
      const centre: Vec = [(f.pts[0]![0] + f.pts[2]![0]) / 2, (f.pts[0]![1] + f.pts[2]![1]) / 2, (f.pts[0]![2] + f.pts[2]![2]) / 2];
      if (dot(f.n, sub(this.eye, centre)) <= 0) continue;
      const light = 0.52 + 0.48 * Math.max(0, dot(f.n, LIGHT));
      const lit = mix([0, 0, 0], color, light);
      const top = f.side ? mix(lit, [255, 255, 255], 0.1) : mix(lit, [255, 255, 255], 0.18);
      if (f.side) {
        const a = this.project(f.pts[3]!);
        const b = this.project(f.pts[0]!);
        const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
        g.addColorStop(0, css(top));
        g.addColorStop(1, css(mix(lit, [0, 0, 0], 0.34)));
        this.poly(f.pts, g as unknown as string, css(mix(lit, [255, 255, 255], 0.22), 0.5));
      } else {
        this.poly(f.pts, css(top), css(mix(lit, [255, 255, 255], 0.5), 0.7));
      }
    }
    c.restore();
  }

  protected chip(text: string, x: number, y: number, fill: Rgb, ink: Rgb, size: number, alpha = 1): void {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.font = `600 ${String(size)}px ${this.font}`;
    const w = c.measureText(text).width + size * 0.9;
    const h = size * 1.55;
    // A label is never cut off by the edge of the picture: it is moved inside instead.
    if (w + 8 <= this.w) x = Math.min(this.w - 4 - w / 2, Math.max(4 + w / 2, x));
    if (h + 8 <= this.h) y = Math.min(this.h - 4 - h / 2, Math.max(4 + h / 2, y));
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
    c.fillStyle = css(fill);
    c.fill();
    c.fillStyle = css(ink);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y + size * 0.04);
    c.restore();
  }

  protected resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.draw();
  }

  protected readPalette(): Palette {
    const style = getComputedStyle(this.canvas);
    const probe = this.ctx;
    const read = (name: string, fallback: string): Rgb => {
      probe.fillStyle = '#000';
      probe.fillStyle = style.getPropertyValue(name).trim() || fallback;
      const v = String(probe.fillStyle);
      if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
      const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(v);
      return m === null ? [128, 128, 128] : [Number(m[1]), Number(m[2]), Number(m[3])];
    };
    this.font = style.getPropertyValue('--f-sans').trim() || this.font;
    this.mono = style.getPropertyValue('--f-mono').trim() || this.mono;
    const bg = read('--c-bg', '#0d0d0d');
    const text = read('--c-text', '#f0f0f5');
    const dark = bg[0] + bg[1] + bg[2] < 380;
    const accent = read('--c-accent', '#38bdf8');
    // At rest a pillar is porcelain on the dark floor, as on the home page's stage; on the light
    // ground it stays a mid steel, so the white numeral on it can still be read.
    const steel: Rgb = dark ? read('--p-bone-200', '#eae7dd') : [158, 162, 170];
    return {
      bg,
      text,
      dark,
      muted: read('--c-text-secondary', '#a0a0b0'),
      floor: dark ? mix(bg, [84, 86, 92], 0.55) : mix(bg, [128, 132, 140], 0.3),
      floorEdge: accent,
      // Neutral whatever the studio: the pillars at rest carry no meaning; colour is for the pair in hand.
      idle: steel,
      compare: read('--c-warning', '#fbbf24'),
      // Writing is rose and reading is a neutral (a mid bone on the dark floor, ink on the light one):
      // the signal colour is a blue now, so a blue "read" could be mistaken for the pair in hand,
      // and two roles must never share a colour.
      // The pair changing places is the signal colour, as on the home page.
      swap: accent,
      write: read('--c-modelled', '#fda4af'),
      read: read('--c-read', dark ? '#857f6f' : '#0b0c10'),
      fixed: read('--c-success', '#34d399'),
      bad: read('--c-danger', '#f87171'),
      derived: read('--c-derived', '#9cc9e8'),
      onRole: dark ? bg : [255, 255, 255],
    };
  }

  private readonly onDown = (e: PointerEvent): void => {
    this.drag = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
    this.canvas.setPointerCapture(e.pointerId);
  };
  private readonly onMove = (e: PointerEvent): void => {
    if (this.drag === null) return;
    this.yaw = clamp(this.drag.yaw - (e.clientX - this.drag.x) * 0.006, -1.1, 1.1);
    this.pitch = clamp(this.drag.pitch + (e.clientY - this.drag.y) * 0.005, 0.12, 1.0);
    if (this.progress >= 1) this.draw();
  };
  private readonly onUp = (e: PointerEvent): void => {
    this.drag = null;
    if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
  };
}
