import { Stage3D, clamp, css, easeInOut, easeOutBack, mix, type Rgb, type Vec } from './Stage3D.js';
import type { PatternFrame, PatternRun } from './patternView.js';

const THICK = 0.22;
/** A five-pointed star of radius 1 standing upright, outline in order. */
const STAR: ReadonlyArray<readonly [number, number]> = Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 === 0 ? 1 : 0.46;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

/**
 * The page a pattern is printed on. Every star is a solid star and every letter or digit a solid
 * character, standing in its own row and column; a space holds its place, and a small dot marks
 * each place the finished pattern will fill.
 */
export class PatternScene extends Stage3D {
  private frame: PatternFrame | null = null;
  private t = 1;
  private penFrom: { col: number; row: number } | null = null;
  private penAt: { col: number; row: number } | null = null;

  constructor(canvas: HTMLCanvasElement, private readonly run: PatternRun) {
    super(canvas, -0.15, 0.12);
    this.resize();
  }

  refreshTheme(): void {
    this.palette = this.readPalette();
    this.draw();
  }

  setFrame(frame: PatternFrame, ms: number): void {
    this.penFrom = this.penAt;
    this.frame = frame;
    this.penAt = frame.pen === null ? null : { col: frame.pen.col, row: frame.row };
    this.play(ms);
  }

  protected apply(t: number): void {
    this.t = t;
  }

  private at(row: number, col: number): Vec {
    return [col - (this.run.cols - 1) / 2, (this.run.count - 1) / 2 - row, 0];
  }

  protected draw(): void {
    if (this.w === 0 || this.h === 0) return;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const { cols, count } = this.run;
    const x = cols / 2 + 0.35;
    const y = count / 2 + 0.35;
    const size = Math.max(cols, count);
    const gutter = 0.6 + size * 0.08;
    this.fit([[-x - gutter, y, 0], [x, y, 0], [x, -y - 0.5, 0], [-x - gutter, -y - 0.5, 0]], [0, 0, 0], size * 2 + 6);

    const p = this.palette;
    // The sheet, with the row in hand lit across it.
    this.box(0, -y, y, -0.42, x * 2, 0.12, mix(p.bg, p.floor, 0.75), 1);
    if (!p.dark) this.poly([[-x, -y, -0.36], [x, -y, -0.36], [x, y, -0.36], [-x, y, -0.36]], css(mix(p.bg, [255, 255, 255], 0.6)));
    const f = this.frame;
    if (f === null) return;
    if (f.row >= 0) {
      const [, ry] = this.at(f.row, 0);
      this.poly([[-x, ry - 0.5, -0.35], [x, ry - 0.5, -0.35], [x, ry + 0.5, -0.35], [-x, ry + 0.5, -0.35]], css(p.compare, 0.14));
    }

    const numSize = clamp(this.unit * 0.36, 10, 15);
    for (let r = 0; r < count; r++) {
      const s = this.project([-x - 0.28, this.at(r, 0)[1], 0]);
      if (r === f.row && f.rowLabel !== null) continue;
      c.font = `500 ${String(numSize)}px ${this.font}`;
      c.fillStyle = css(p.muted);
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillText(String(r + 1), s.x, s.y);
    }

    const cells: Array<{ ch: string; pos: Vec; row: number; col: number; new: number }> = [];
    for (let r = 0; r < count; r++) {
      const text = f.rows[r] ?? '';
      const want = this.run.expected[r] ?? '';
      const fresh = f.fresh.find((q) => q.row === r);
      for (let k = 0; k < Math.max(text.length, want.length); k++) {
        const ch = text[k] ?? ' ';
        const pos = this.at(r, k);
        if (ch !== ' ') cells.push({ ch, pos, row: r, col: k, new: fresh !== undefined && k >= fresh.from && k < fresh.to ? k - fresh.from + f.fresh.indexOf(fresh) * 2 : -1 });
        if ((want[k] ?? ' ') !== ' ' && (ch === ' ' || (this.t < 0.6 && cells[cells.length - 1]!.new >= 0))) {
          const s = this.project([pos[0], pos[1], -0.34]);
          c.beginPath();
          c.arc(s.x, s.y, clamp(this.unit * 0.07, 1.5, 5), 0, Math.PI * 2);
          c.fillStyle = css(p.muted, 0.55);
          c.fill();
        }
      }
    }

    const lastNew = Math.max(1, ...cells.map((q) => q.new + 1));
    const order = [...cells].sort((a, b) => this.project(b.pos).depth - this.project(a.pos).depth);
    for (const q of order) {
      let grow = 1;
      let color: Rgb = p.swap;
      if (q.new >= 0) {
        // A run of characters goes down left to right, as it is read.
        const start = (q.new / lastNew) * 0.55;
        grow = easeOutBack(clamp((this.t - start) / 0.45, 0, 1));
        color = p.compare;
      }
      if (grow <= 0.02) continue;
      if (q.ch === '*') this.star(q.pos, 0.46 * grow, color);
      else this.glyph(q.ch, q.pos, grow, color);
    }

    const chip = clamp(this.unit * 0.34, 11, 15);
    if (f.row >= 0 && f.rowLabel !== null) {
      const s = this.project([-x - gutter / 2, this.at(f.row, 0)[1], 0]);
      this.chip(f.rowLabel, s.x, s.y, p.compare, p.onRole, chip);
    }
    if (f.pen !== null && this.penAt !== null) {
      const from = this.penFrom ?? this.penAt;
      const e = easeInOut(this.t);
      const a = this.project(this.at(from.row + (this.penAt.row - from.row) * e + 0.82, Math.min(cols - 1, from.col + (this.penAt.col - from.col) * e)));
      this.chip(f.pen.label, a.x, a.y, p.text, p.bg, chip);
    }
  }

  /** A solid star: its lit sides, then its face. */
  private star(at: Vec, radius: number, color: Rgb): void {
    const front = STAR.map(([sx, sy]): Vec => [at[0] + sx * radius, at[1] + sy * radius, at[2] + THICK / 2]);
    const back = front.map((v): Vec => [v[0], v[1], at[2] - THICK / 2]);
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length;
      const a = front[i]!;
      const b = front[j]!;
      const top = clamp((a[0] - b[0]) / radius, 0, 1);
      const side = css(mix(color, [0, 0, 0], 0.58 - top * 0.3));
      this.poly([a, b, back[j]!, back[i]!], side, side);
    }
    this.poly(front, css(color), css(mix(color, [255, 255, 255], this.palette.dark ? 0.45 : 0.2), 0.8));
  }

  /** A solid letter or digit: the same character laid from back to front, the last one lit. */
  private glyph(ch: string, at: Vec, grow: number, color: Rgb): void {
    const c = this.ctx;
    const low = this.project([at[0], at[1] - 0.5, 0]);
    const high = this.project([at[0], at[1] + 0.5, 0]);
    c.font = `700 ${String(Math.max(1, Math.abs(low.y - high.y) * 0.92 * grow))}px ${this.mono}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const layers = 4;
    for (let i = 0; i <= layers; i++) {
      const s = this.project([at[0], at[1] - 0.03, at[2] - THICK / 2 + (THICK * i) / layers]);
      c.fillStyle = css(i === layers ? color : mix(color, [0, 0, 0], 0.5));
      c.fillText(ch, s.x, s.y);
    }
  }
}
